package com.smarthome.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarthome.model.*;
import com.smarthome.repository.RuleRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.*;

@Service
public class RuleEvaluationService {
    private static final Logger logger = LoggerFactory.getLogger(RuleEvaluationService.class);
    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");
    private static final String DEFAULT_TIMEZONE = "Asia/Shanghai";

    private final MessageQueueService messageQueueService;
    private final ObjectMapper objectMapper;
    private final RuleRepository ruleRepository;
    private final Map<String, Rule> rules;
    private final Map<String, DeviceState> deviceStates;
    private final Map<String, LocalTime> lastTimeConditionCheck;

    public RuleEvaluationService(
            MessageQueueService messageQueueService,
            RuleRepository ruleRepository) {
        this.messageQueueService = messageQueueService;
        this.ruleRepository = ruleRepository;
        this.objectMapper = new ObjectMapper();
        this.rules = new ConcurrentHashMap<>();
        this.deviceStates = new ConcurrentHashMap<>();
        this.lastTimeConditionCheck = new ConcurrentHashMap<>();
        initializeDeviceStates();
    }

    private void initializeDeviceStates() {
        deviceStates.put("light-1", new DeviceState());
        deviceStates.put("light-2", new DeviceState());
        deviceStates.put("light-3", new DeviceState());
        deviceStates.put("thermo-1", new DeviceState());
        deviceStates.put("thermo-2", new DeviceState());
        deviceStates.put("switch-1", new DeviceState());
    }

    @PostConstruct
    public void init() {
        loadRulesFromDatabase();
        messageQueueService.onMessage(this::handleMessage);
        logger.info("Rule Evaluation Service initialized. Loaded {} rules. Time condition monitor started.", rules.size());
    }

    /**
     * 从数据库加载所有规则到内存
     */
    private void loadRulesFromDatabase() {
        try {
            List<RuleEntity> entities = ruleRepository.findAll();
            for (RuleEntity entity : entities) {
                try {
                    Rule rule = entity.toRule(objectMapper);
                    rules.put(rule.getId(), rule);
                } catch (Exception e) {
                    logger.error("Failed to deserialize rule: id={}", entity.getId(), e);
                }
            }
            logger.info("Loaded {} rules from database", entities.size());
        } catch (Exception e) {
            logger.error("Failed to load rules from database", e);
        }
    }

    /**
     * 将规则持久化到数据库
     */
    private void saveRuleToDatabase(Rule rule) {
        try {
            RuleEntity entity = RuleEntity.fromRule(rule, objectMapper);
            ruleRepository.save(entity);
            logger.debug("Rule persisted to database: id={}, name={}", rule.getId(), rule.getName());
        } catch (Exception e) {
            logger.error("Failed to persist rule to database: id={}", rule.getId(), e);
        }
    }

    /**
     * 从数据库删除规则
     */
    private void deleteRuleFromDatabase(String ruleId) {
        try {
            ruleRepository.deleteById(ruleId);
            logger.debug("Rule deleted from database: id={}", ruleId);
        } catch (Exception e) {
            logger.error("Failed to delete rule from database: id={}", ruleId, e);
        }
    }

    @PreDestroy
    public void destroy() {
        logger.info("Rule Evaluation Service shutting down");
    }

    /**
     * 定时任务：每分钟扫描一次，评估时间条件规则
     */
    @Scheduled(fixedRate = 60000)
    public void scheduledTimeRuleEvaluation() {
        logger.debug("Scheduled time rule evaluation started");
        evaluateTimeRules();
    }

    private void handleMessage(MQMessage message) {
        logger.debug("Handling message: type={}", message.getType());
        switch (message.getType()) {
            case "DEVICE_CHANGE":
                handleDeviceChange(message);
                break;
            case "RULE_SAVED":
                handleRuleSaved(message);
                break;
            case "TRIGGER_RULE":
                handleTriggerRule(message);
                break;
            case "EVALUATE_RULES":
                evaluateAllRules();
                break;
            default:
                logger.warn("Unknown message type: {}", message.getType());
        }
    }

    private void handleDeviceChange(MQMessage message) {
        Map<String, Object> payload = message.getPayloadAsMap();
        if (payload == null) return;

        String deviceId = (String) payload.get("deviceId");
        @SuppressWarnings("unchecked")
        Map<String, Object> deviceMap = (Map<String, Object>) payload.get("device");
        if (deviceMap != null && deviceId != null) {
            @SuppressWarnings("unchecked")
            Map<String, Object> stateMap = (Map<String, Object>) deviceMap.get("state");
            if (stateMap != null) {
                DeviceState state = new DeviceState();
                state.setOn(Boolean.TRUE.equals(stateMap.get("on")));
                state.setColorTemp(stateMap.get("colorTemp") != null ?
                    ((Number) stateMap.get("colorTemp")).intValue() : null);
                state.setTemperature(stateMap.get("temperature") != null ?
                    ((Number) stateMap.get("temperature")).intValue() : null);
                state.setBrightness(stateMap.get("brightness") != null ?
                    ((Number) stateMap.get("brightness")).intValue() : null);
                deviceStates.put(deviceId, state);
            }
        }
        evaluateAllRules();
    }

    private void handleRuleSaved(MQMessage message) {
        Map<String, Object> payload = message.getPayloadAsMap();
        if (payload == null) return;

        @SuppressWarnings("unchecked")
        Map<String, Object> ruleMap = (Map<String, Object>) payload.get("rule");
        if (ruleMap != null) {
            try {
                Rule rule = objectMapper.convertValue(ruleMap, Rule.class);
                rules.put(rule.getId(), rule);
                saveRuleToDatabase(rule);
                logger.info("Rule saved: id={}, name={}", rule.getId(), rule.getName());
            } catch (Exception e) {
                logger.error("Failed to parse rule", e);
            }
        }
    }

    private void handleTriggerRule(MQMessage message) {
        Map<String, Object> payload = message.getPayloadAsMap();
        if (payload == null) return;

        String ruleId = (String) payload.get("ruleId");
        Rule rule = rules.get(ruleId);
        if (rule != null) {
            executeRuleActions(rule);
        }
    }

    /**
     * 专门用于评估时间条件规则，避免重复触发
     */
    private void evaluateTimeRules() {
        logger.debug("Evaluating time-based rules, total: {}", rules.size());
        for (Rule rule : rules.values()) {
            if (rule.shouldExecute() && hasTimeCondition(rule)) {
                if (evaluateConditions(rule)) {
                    logger.info("Time-based rule matched: id={}, name={}", rule.getId(), rule.getName());
                    executeRuleActions(rule);
                    notifyRuleMatched(rule);
                    if (rule.isOneTime()) {
                        rule.markExecuted();
                        saveRuleToDatabase(rule);
                        logger.info("One-time rule marked as executed: id={}", rule.getId());
                    }
                }
            }
        }
    }

    /**
     * 检查规则是否包含时间条件
     */
    private boolean hasTimeCondition(Rule rule) {
        return rule.getConditions().stream()
                .anyMatch(c -> "time".equals(c.getType()));
    }

    public void evaluateAllRules() {
        logger.debug("Evaluating all rules, total: {}", rules.size());
        for (Rule rule : rules.values()) {
            if (rule.shouldExecute()) {
                if (evaluateConditions(rule)) {
                    logger.info("Rule matched: id={}, name={}", rule.getId(), rule.getName());
                    executeRuleActions(rule);
                    notifyRuleMatched(rule);
                    if (rule.isOneTime()) {
                        rule.markExecuted();
                        saveRuleToDatabase(rule);
                        logger.info("One-time rule marked as executed: id={}", rule.getId());
                    }
                }
            }
        }
    }

    private boolean evaluateConditions(Rule rule) {
        if (rule.getConditions() == null || rule.getConditions().isEmpty()) {
            return false;
        }

        List<Boolean> results = new ArrayList<>();
        for (Condition condition : rule.getConditions()) {
            results.add(evaluateCondition(condition));
        }

        if ("OR".equals(rule.getConditionLogic())) {
            return results.contains(true);
        } else {
            return !results.contains(false);
        }
    }

    private boolean evaluateCondition(Condition condition) {
        switch (condition.getType()) {
            case "time":
                return evaluateTimeCondition(condition);
            case "device":
                return evaluateDeviceCondition(condition);
            case "presence":
                return evaluatePresenceCondition(condition);
            default:
                logger.warn("Unknown condition type: {}", condition.getType());
                return false;
        }
    }

    /**
     * 评估时间条件，支持时区处理和避免重复触发
     */
    private boolean evaluateTimeCondition(Condition condition) {
        try {
            String timezone = DEFAULT_TIMEZONE;
            ZoneId zoneId = ZoneId.of(timezone);
            
            ZonedDateTime now = ZonedDateTime.now(zoneId);
            LocalTime currentTime = now.toLocalTime();
            String currentTimeStr = currentTime.format(TIME_FORMATTER);
            
            String targetTimeStr = String.valueOf(condition.getValue());
            LocalTime targetTime = LocalTime.parse(targetTimeStr, TIME_FORMATTER);
            
            String operator = condition.getOperator();
            
            String conditionKey = condition.getId() + "_" + currentTimeStr;
            LocalTime lastChecked = lastTimeConditionCheck.get(conditionKey);
            
            // 如果是 equals 条件，检查是否在当前分钟内，避免重复触发
            if ("equals".equals(operator)) {
                if (lastChecked != null && lastChecked.getMinute() == currentTime.getMinute()) {
                    logger.debug("Skipping duplicate time check: condition={}", condition.getId());
                    return false;
                }
                lastTimeConditionCheck.put(conditionKey, currentTime);
                return isSameMinute(currentTime, targetTime);
            }
            
            // 其他条件直接比较
            switch (operator) {
                case "greaterThan":
                    return currentTime.isAfter(targetTime);
                case "lessThan":
                    return currentTime.isBefore(targetTime);
                default:
                    return false;
            }
            
        } catch (Exception e) {
            logger.error("Error evaluating time condition: conditionId={}", condition.getId(), e);
            return false;
        }
    }

    /**
     * 检查两个时间是否在同一分钟内
     */
    private boolean isSameMinute(LocalTime time1, LocalTime time2) {
        return time1.getHour() == time2.getHour() && time1.getMinute() == time2.getMinute();
    }

    private boolean evaluateDeviceCondition(Condition condition) {
        DeviceState state = deviceStates.get(condition.getDeviceId());
        if (state == null) return false;

        Object targetValue = condition.getValue();
        String operator = condition.getOperator();

        if (targetValue instanceof Boolean) {
            return evaluateBooleanCondition(state.isOn(), (Boolean) targetValue, operator);
        } else if (targetValue instanceof Number) {
            int target = ((Number) targetValue).intValue();
            if (state.getTemperature() != null) {
                return evaluateNumericCondition(state.getTemperature(), target, operator);
            } else if (state.getColorTemp() != null) {
                return evaluateNumericCondition(state.getColorTemp(), target, operator);
            }
        }
        return false;
    }

    private boolean evaluatePresenceCondition(Condition condition) {
        Object value = condition.getValue();
        return value instanceof Boolean && (Boolean) value;
    }

    private boolean evaluateBooleanCondition(boolean actual, boolean target, String operator) {
        switch (operator) {
            case "equals":
                return actual == target;
            case "notEquals":
                return actual != target;
            default:
                return false;
        }
    }

    private boolean evaluateNumericCondition(int actual, int target, String operator) {
        switch (operator) {
            case "equals":
                return actual == target;
            case "greaterThan":
                return actual > target;
            case "lessThan":
                return actual < target;
            case "between":
                return actual >= target;
            default:
                return false;
        }
    }

    private void executeRuleActions(Rule rule) {
        if (rule.getActions() == null) return;

        for (Action action : rule.getActions()) {
            if ("device".equals(action.getType())) {
                notifyActionExecute(rule.getId(), action);
            } else if ("scene".equals(action.getType())) {
                notifySceneActivate(action.getTargetId());
            }
        }
    }

    private void notifyActionExecute(String ruleId, Action action) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("ruleId", ruleId);
        payload.put("action", action);

        MQMessage message = new MQMessage("ACTION_EXECUTE", payload, System.currentTimeMillis());
        messageQueueService.publishToNode(message);
        logger.debug("Notified action execution: ruleId={}, action={}", ruleId, action.getTargetId());
    }

    private void notifyRuleMatched(Rule rule) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("ruleId", rule.getId());
        payload.put("actions", rule.getActions());

        MQMessage message = new MQMessage("RULE_MATCHED", payload, System.currentTimeMillis());
        messageQueueService.publishToNode(message);
    }

    private void notifySceneActivate(String sceneName) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("sceneName", sceneName);

        MQMessage message = new MQMessage("SCENE_ACTIVATE", payload, System.currentTimeMillis());
        messageQueueService.publishToNode(message);
        logger.debug("Notified scene activation: {}", sceneName);
    }

    public void saveRule(Rule rule) {
        rules.put(rule.getId(), rule);
        saveRuleToDatabase(rule);
        logger.info("Rule saved and persisted: id={}, name={}", rule.getId(), rule.getName());
    }

    public void deleteRule(String ruleId) {
        rules.remove(ruleId);
        deleteRuleFromDatabase(ruleId);
        logger.info("Rule deleted from memory and database: id={}", ruleId);
    }

    public List<Rule> getAllRules() {
        return new ArrayList<>(rules.values());
    }
}
