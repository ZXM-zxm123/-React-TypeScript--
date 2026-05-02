package com.smarthome.model;

public class Command {
    private String action;
    private Integer value;

    public Command() {}

    public Command(String action, Integer value) {
        this.action = action;
        this.value = value;
    }

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public Integer getValue() { return value; }
    public void setValue(Integer value) { this.value = value; }
}
