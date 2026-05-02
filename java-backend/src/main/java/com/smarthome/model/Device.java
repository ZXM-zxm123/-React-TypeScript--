package com.smarthome.model;

public class Device {
    private String id;
    private String name;
    private String type;
    private String room;
    private DeviceState state;

    public Device() {}

    public Device(String id, String name, String type, String room, DeviceState state) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.room = room;
        this.state = state;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getRoom() { return room; }
    public void setRoom(String room) { this.room = room; }

    public DeviceState getState() { return state; }
    public void setState(DeviceState state) { this.state = state; }
}
