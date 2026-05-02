package com.smarthome.model;

public class Condition {
    private String id;
    private String type;
    private String operator;
    private Object value;
    private String deviceId;

    public Condition() {}

    public Condition(String id, String type, String operator, Object value, String deviceId) {
        this.id = id;
        this.type = type;
        this.operator = operator;
        this.value = value;
        this.deviceId = deviceId;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getOperator() { return operator; }
    public void setOperator(String operator) { this.operator = operator; }

    public Object getValue() { return value; }
    public void setValue(Object value) { this.value = value; }

    public String getDeviceId() { return deviceId; }
    public void setDeviceId(String deviceId) { this.deviceId = deviceId; }
}
