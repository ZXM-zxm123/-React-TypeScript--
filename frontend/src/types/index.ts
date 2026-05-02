export interface Device {
  id: string;
  name: string;
  type: 'light' | 'thermostat' | 'switch';
  room: string;
  state: DeviceState;
}

export interface DeviceState {
  on: boolean;
  colorTemp?: number;
  temperature?: number;
  brightness?: number;
}

export interface Condition {
  id: string;
  type: 'time' | 'device' | 'presence';
  operator: 'equals' | 'greaterThan' | 'lessThan' | 'between' | 'contains';
  value: string | number | boolean;
  deviceId?: string;
}

export interface Action {
  id: string;
  type: 'device' | 'scene';
  targetId: string;
  command: Command;
}

export interface Command {
  action: 'on' | 'off' | 'setColorTemp' | 'setTemperature' | 'setBrightness';
  value?: number;
}

export interface Rule {
  id: string;
  name: string;
  conditions: Condition[];
  conditionLogic: 'AND' | 'OR';
  actions: Action[];
  enabled: boolean;
  oneTime?: boolean;
  executed?: boolean;
  lastExecutedAt?: string;
  timezone?: string;
}

export type SceneName = 'away' | 'home' | 'sleep';

export interface Scene {
  name: SceneName;
  label: string;
  icon: string;
  rules: string[];
}

export interface WSMessage {
  type: string;
  [key: string]: unknown;
}

export interface DeviceUpdateMessage extends WSMessage {
  type: 'DEVICE_UPDATE';
  deviceId: string;
  state: DeviceState;
}

export interface SceneActivatedMessage extends WSMessage {
  type: 'SCENE_ACTIVATED';
  sceneName: SceneName;
}

export interface RuleTriggeredMessage extends WSMessage {
  type: 'RULE_TRIGGERED';
  ruleId: string;
  actions: Action[];
}
