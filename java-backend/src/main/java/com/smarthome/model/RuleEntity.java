package com.smarthome.model;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "rules")
public class RuleEntity {

    @Id
    private String id;

    @Column(nullable = false)
    private String name;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "TEXT")
    private String conditionsJson;

    @Column(nullable = false)
    private String conditionLogic;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "TEXT")
    private String actionsJson;

    @Column(nullable = false)
    private boolean enabled;

    @Column(nullable = false)
    private boolean oneTime;

    @Column(nullable = false)
    private boolean executed;

    private Instant lastExecutedAt;

    private String timezone;

    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
        updatedAt = Instant.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    // Convert Rule to RuleEntity
    public static RuleEntity fromRule(Rule rule, ObjectMapper objectMapper) {
        RuleEntity entity = new RuleEntity();
        entity.setId(rule.getId());
        entity.setName(rule.getName());
        entity.setConditionLogic(rule.getConditionLogic());
        entity.setEnabled(rule.isEnabled());
        entity.setOneTime(rule.isOneTime());
        entity.setExecuted(rule.isExecuted());
        entity.setLastExecutedAt(rule.getLastExecutedAt());
        entity.setTimezone(rule.getTimezone());

        try {
            if (rule.getConditions() != null) {
                entity.setConditionsJson(objectMapper.writeValueAsString(rule.getConditions()));
            }
            if (rule.getActions() != null) {
                entity.setActionsJson(objectMapper.writeValueAsString(rule.getActions()));
            }
        } catch (Exception e) {
            throw new RuntimeException("Failed to serialize rule", e);
        }

        return entity;
    }

    // Convert RuleEntity to Rule
    public Rule toRule(ObjectMapper objectMapper) {
        Rule rule = new Rule();
        rule.setId(this.id);
        rule.setName(this.name);
        rule.setConditionLogic(this.conditionLogic);
        rule.setEnabled(this.enabled);
        rule.setOneTime(this.oneTime);
        rule.setExecuted(this.executed);
        rule.setLastExecutedAt(this.lastExecutedAt);
        rule.setTimezone(this.timezone);

        try {
            if (this.conditionsJson != null) {
                rule.setConditions(objectMapper.readValue(this.conditionsJson, new TypeReference<List<Condition>>() {}));
            }
            if (this.actionsJson != null) {
                rule.setActions(objectMapper.readValue(this.actionsJson, new TypeReference<List<Action>>() {}));
            }
        } catch (Exception e) {
            throw new RuntimeException("Failed to deserialize rule", e);
        }

        return rule;
    }
}
