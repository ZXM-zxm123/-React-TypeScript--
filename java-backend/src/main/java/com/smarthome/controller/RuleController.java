package com.smarthome.controller;

import com.smarthome.model.MQMessage;
import com.smarthome.model.Rule;
import com.smarthome.service.MessageQueueService;
import com.smarthome.service.RuleEvaluationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rules")
@CrossOrigin(origins = "*")
public class RuleController {
    private final RuleEvaluationService ruleEvaluationService;
    private final MessageQueueService messageQueueService;

    public RuleController(RuleEvaluationService ruleEvaluationService,
                          MessageQueueService messageQueueService) {
        this.ruleEvaluationService = ruleEvaluationService;
        this.messageQueueService = messageQueueService;
    }

    @GetMapping
    public ResponseEntity<List<Rule>> getAllRules() {
        return ResponseEntity.ok(ruleEvaluationService.getAllRules());
    }

    @PostMapping
    public ResponseEntity<Rule> saveRule(@RequestBody Rule rule) {
        ruleEvaluationService.saveRule(rule);

        Map<String, Object> payload = new HashMap<>();
        payload.put("rule", rule);
        MQMessage message = new MQMessage("RULE_SAVED", payload, System.currentTimeMillis());
        messageQueueService.publishToNode(message);

        return ResponseEntity.ok(rule);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRule(@PathVariable String id) {
        ruleEvaluationService.deleteRule(id);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/evaluate")
    public ResponseEntity<Void> evaluateRules() {
        ruleEvaluationService.evaluateAllRules();
        return ResponseEntity.ok().build();
    }

    @PostMapping("/trigger/{id}")
    public ResponseEntity<Void> triggerRule(@PathVariable String id) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("ruleId", id);
        MQMessage message = new MQMessage("TRIGGER_RULE", payload, System.currentTimeMillis());
        messageQueueService.publishToNode(message);
        return ResponseEntity.ok().build();
    }
}
