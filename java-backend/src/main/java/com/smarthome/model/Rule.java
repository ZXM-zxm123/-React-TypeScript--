package com.smarthome.model;

import java.util.List;

public class Rule {
    private String id;
    private String name;
    private List<Condition> conditions;
    private String conditionLogic;
    private List<Action> actions;
    private boolean enabled;

    public Rule() {}

    public Rule(String id, String name, List<Condition> conditions, String conditionLogic,
                List<Action> actions, boolean enabled) {
        this.id = id;
        this.name = name;
        this.conditions = conditions;
        this.conditionLogic = conditionLogic;
        this.actions = actions;
        this.enabled = enabled;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public List<Condition> getConditions() { return conditions; }
    public void setConditions(List<Condition> conditions) { this.conditions = conditions; }

    public String getConditionLogic() { return conditionLogic; }
    public void setConditionLogic(String conditionLogic) { this.conditionLogic = conditionLogic; }

    public List<Action> getActions() { return actions; }
    public void setActions(List<Action> actions) { this.actions = actions; }

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
}
