package com.smarthome.model;

public class DeviceState {
    private boolean on;
    private Integer colorTemp;
    private Integer temperature;
    private Integer brightness;

    public DeviceState() {}

    public boolean isOn() { return on; }
    public void setOn(boolean on) { this.on = on; }

    public Integer getColorTemp() { return colorTemp; }
    public void setColorTemp(Integer colorTemp) { this.colorTemp = colorTemp; }

    public Integer getTemperature() { return temperature; }
    public void setTemperature(Integer temperature) { this.temperature = temperature; }

    public Integer getBrightness() { return brightness; }
    public void setBrightness(Integer brightness) { this.brightness = brightness; }
}
