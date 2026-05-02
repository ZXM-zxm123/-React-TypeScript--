package com.smarthome.model;

public class Action {
    private String id;
    private String type;
    private String targetId;
    private Command command;

    public Action() {}

    public Action(String id, String type, String targetId, Command command) {
        this.id = id;
        this.type = type;
        this.targetId = targetId;
        this.command = command;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getTargetId() { return targetId; }
    public void setTargetId(String targetId) { this.targetId = targetId; }

    public Command getCommand() { return command; }
    public void setCommand(Command command) { this.command = command; }
}
