package com.smarthome.model;

import java.util.List;
import java.util.ArrayList;
import java.time.Instant;

public class Rule {
    private String id;
    private String name;
    private List<Condition> conditions;
    private String conditionLogic;
    private List<Action> actions;
    private boolean enabled;
    private boolean oneTime;
    private boolean executed;
    private Instant lastExecutedAt;
    private String timezone;

    public Rule() {
        this.oneTime = false;
        this.executed = false;
        this.timezone = "Asia/Shanghai";
    }

    public Rule(String id, String name, List<Condition> conditions, String conditionLogic,
                List<Action> actions, boolean enabled) {
        this.id = id;
        this.name = name;
        this.conditions = conditions;
        this.conditionLogic = conditionLogic;
        this.actions = actions;
        this.enabled = enabled;
        this.oneTime = false;
        this.executed = false;
        this.timezone = "Asia/Shanghai";
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public List<Condition> getConditions() { 
        return conditions != null ? conditions : new ArrayList<>(); 
    }
    public void setConditions(List<Condition> conditions) { this.conditions = conditions; }

    public String getConditionLogic() { return conditionLogic; }
    public void setConditionLogic(String conditionLogic) { this.conditionLogic = conditionLogic; }

    public List<Action> getActions() { 
        return actions != null ? actions : new ArrayList<>(); 
    }
    public void setActions(List<Action> actions) { this.actions = actions; }

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }

    public boolean isOneTime() { return oneTime; }
    public void setOneTime(boolean oneTime) { this.oneTime = oneTime; }

    public boolean isExecuted() { return executed; }
    public void setExecuted(boolean executed) { this.executed = executed; }

    public Instant getLastExecutedAt() { return lastExecutedAt; }
    public void setLastExecutedAt(Instant lastExecutedAt) { this.lastExecutedAt = lastExecutedAt; }

    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }

    public boolean shouldExecute() {
        if (!enabled) return false;
        if (oneTime && executed) return false;
        return true;
    }

    public void markExecuted() {
        this.executed = true;
        this.lastExecutedAt = Instant.now();
    }
}
