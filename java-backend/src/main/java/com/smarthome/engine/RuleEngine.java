package com.smarthome.engine;

import com.smarthome.model.Condition;
import com.smarthome.model.DeviceState;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;

@Component
public class RuleEngine {
    private static final Logger logger = LoggerFactory.getLogger(RuleEngine.class);
    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");

    private final Map<String, DeviceState> deviceStateCache;

    public RuleEngine() {
        this.deviceStateCache = new java.util.concurrent.ConcurrentHashMap<>();
    }

    public void updateDeviceState(String deviceId, DeviceState state) {
        deviceStateCache.put(deviceId, state);
    }

    public DeviceState getDeviceState(String deviceId) {
        return deviceStateCache.get(deviceId);
    }

    public boolean evaluateCondition(Condition condition) {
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

    private boolean evaluateTimeCondition(Condition condition) {
        LocalTime now = LocalTime.now();
        String currentTime = now.format(TIME_FORMATTER);
        String targetTime = String.valueOf(condition.getValue());
        String operator = condition.getOperator();

        int comparison = currentTime.compareTo(targetTime);
        switch (operator) {
            case "equals":
                return comparison == 0;
            case "greaterThan":
                return comparison > 0;
            case "lessThan":
                return comparison < 0;
            default:
                return false;
        }
    }

    private boolean evaluateDeviceCondition(Condition condition) {
        DeviceState state = deviceStateCache.get(condition.getDeviceId());
        if (state == null) return false;

        Object targetValue = condition.getValue();
        String operator = condition.getOperator();

        if (targetValue instanceof Boolean) {
            boolean actual = state.isOn();
            boolean target = (Boolean) targetValue;
            if ("equals".equals(operator)) return actual == target;
            if ("notEquals".equals(operator)) return actual != target;
        } else if (targetValue instanceof Number) {
            int target = ((Number) targetValue).intValue();
            if (state.getTemperature() != null) {
                return compareNumeric(state.getTemperature(), target, operator);
            } else if (state.getColorTemp() != null) {
                return compareNumeric(state.getColorTemp(), target, operator);
            }
        }
        return false;
    }

    private boolean evaluatePresenceCondition(Condition condition) {
        Object value = condition.getValue();
        return value instanceof Boolean && (Boolean) value;
    }

    private boolean compareNumeric(int actual, int target, String operator) {
        switch (operator) {
            case "equals":
                return actual == target;
            case "greaterThan":
                return actual > target;
            case "lessThan":
                return actual < target;
            default:
                return false;
        }
    }

    public void clearCache() {
        deviceStateCache.clear();
    }
}
