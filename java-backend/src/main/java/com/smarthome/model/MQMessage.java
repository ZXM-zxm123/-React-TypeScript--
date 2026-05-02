package com.smarthome.model;

import java.util.Map;

public class MQMessage {
    private String type;
    private Object payload;
    private long timestamp;

    public MQMessage() {}

    public MQMessage(String type, Object payload, long timestamp) {
        this.type = type;
        this.payload = payload;
        this.timestamp = timestamp;
    }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public Object getPayload() { return payload; }
    public void setPayload(Object payload) { this.payload = payload; }

    public long getTimestamp() { return timestamp; }
    public void setTimestamp(long timestamp) { this.timestamp = timestamp; }

    @SuppressWarnings("unchecked")
    public Map<String, Object> getPayloadAsMap() {
        if (payload instanceof Map) {
            return (Map<String, Object>) payload;
        }
        return null;
    }
}
