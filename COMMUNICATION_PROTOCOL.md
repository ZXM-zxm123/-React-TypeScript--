# Smart Home System Communication Protocol

## 1. Overview

The system consists of three tiers:
- **Frontend (React + TypeScript)**: User interface, runs in browser
- **Node.js Backend**: WebSocket server, device state management, HTTP API
- **Java Backend**: Rule evaluation engine, processes business logic

Communication flow:
```
Frontend <--WebSocket--> Node.js <--Redis MQ--> Java
```

---

## 2. Frontend to Node.js (WebSocket)

### 2.1 Client -> Server Messages

#### SUBSCRIBE
Subscribe to topics for real-time updates.
```json
{
  "type": "SUBSCRIBE",
  "topics": ["devices", "scenes", "rules"]
}
```

#### DEVICE_CONTROL
Control a device.
```json
{
  "type": "DEVICE_CONTROL",
  "deviceId": "light-1",
  "command": {
    "action": "on" | "off" | "setColorTemp" | "setTemperature" | "setBrightness",
    "value": 4000
  }
}
```

#### VOICE_COMMAND
Send voice recognition text for processing.
```json
{
  "type": "VOICE_COMMAND",
  "text": "打开客厅灯"
}
```

#### SCENE_TRIGGER
Trigger a scene mode.
```json
{
  "type": "SCENE_TRIGGER",
  "sceneName": "away" | "home" | "sleep"
}
```

### 2.2 Server -> Client Messages

#### DEVICE_UPDATE
Broadcast when a device state changes.
```json
{
  "type": "DEVICE_UPDATE",
  "deviceId": "light-1",
  "state": {
    "on": true,
    "colorTemp": 4000
  }
}
```

#### SCENE_ACTIVATED
Broadcast when a scene is activated.
```json
{
  "type": "SCENE_ACTIVATED",
  "sceneName": "away"
}
```

#### RULE_TRIGGERED
Broadcast when a rule is triggered.
```json
{
  "type": "RULE_TRIGGERED",
  "ruleId": "rule-123",
  "actions": [
    {
      "id": "action-1",
      "type": "device",
      "targetId": "light-1",
      "command": { "action": "on" }
    }
  ]
}
```

---

## 3. Node.js to Java (Redis MQ)

### 3.1 Node.js -> Java Channel: `smarthome:node2java`

#### DEVICE_CHANGE
When device state changes.
```json
{
  "type": "DEVICE_CHANGE",
  "payload": {
    "deviceId": "light-1",
    "command": { "action": "on" },
    "device": {
      "id": "light-1",
      "name": "客厅灯",
      "type": "light",
      "room": "客厅",
      "state": { "on": true, "colorTemp": 4000 }
    }
  },
  "timestamp": 1699999999999
}
```

#### RULE_SAVED
When a new rule is created.
```json
{
  "type": "RULE_SAVED",
  "payload": {
    "rule": {
      "id": "rule-123",
      "name": "晚间模式",
      "conditions": [
        { "id": "cond-1", "type": "time", "operator": "equals", "value": "20:00" }
      ],
      "conditionLogic": "AND",
      "actions": [
        { "id": "action-1", "type": "device", "targetId": "light-1", "command": { "action": "off" } }
      ],
      "enabled": true
    }
  },
  "timestamp": 1699999999999
}
```

#### TRIGGER_RULE
Request to trigger a specific rule.
```json
{
  "type": "TRIGGER_RULE",
  "payload": { "ruleId": "rule-123" },
  "timestamp": 1699999999999
}
```

#### EVALUATE_RULES
Request to evaluate all rules.
```json
{
  "type": "EVALUATE_RULES",
  "payload": {},
  "timestamp": 1699999999999
}
```

### 3.2 Java -> Node.js Channel: `smarthome:java2node`

#### ACTION_EXECUTE
Request to execute an action.
```json
{
  "type": "ACTION_EXECUTE",
  "payload": {
    "ruleId": "rule-123",
    "action": {
      "id": "action-1",
      "type": "device",
      "targetId": "light-1",
      "command": { "action": "on" }
    }
  },
  "timestamp": 1699999999999
}
```

#### RULE_MATCHED
Notify that a rule matched and actions will be executed.
```json
{
  "type": "RULE_MATCHED",
  "payload": {
    "ruleId": "rule-123",
    "actions": [
      { "id": "action-1", "type": "device", "targetId": "light-1", "command": { "action": "on" } }
    ]
  },
  "timestamp": 1699999999999
}
```

#### SCENE_ACTIVATE
Request to activate a scene.
```json
{
  "type": "SCENE_ACTIVATE",
  "payload": { "sceneName": "away" },
  "timestamp": 1699999999999
}
```

---

## 4. REST API Endpoints

### Node.js Backend (Port 4000)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/devices` | Get all devices |
| PUT | `/api/devices/:id` | Update device state |
| POST | `/api/scenes/:name` | Trigger scene |
| GET | `/api/rules` | Get all rules |
| POST | `/api/rules` | Create/update rule |
| DELETE | `/api/rules/:id` | Delete rule |

### Java Backend (Port 5000)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/rules` | Get all rules |
| POST | `/api/rules` | Create/update rule |
| DELETE | `/api/rules/:id` | Delete rule |
| POST | `/api/rules/evaluate` | Evaluate all rules |
| POST | `/api/rules/trigger/:id` | Trigger specific rule |

---

## 5. Data Models

### Device
```typescript
interface Device {
  id: string;
  name: string;
  type: 'light' | 'thermostat' | 'switch';
  room: string;
  state: {
    on: boolean;
    colorTemp?: number;
    temperature?: number;
    brightness?: number;
  };
}
```

### Rule
```typescript
interface Rule {
  id: string;
  name: string;
  conditions: Condition[];
  conditionLogic: 'AND' | 'OR';
  actions: Action[];
  enabled: boolean;
}

interface Condition {
  id: string;
  type: 'time' | 'device' | 'presence';
  operator: 'equals' | 'greaterThan' | 'lessThan' | 'between';
  value: string | number | boolean;
  deviceId?: string;
}

interface Action {
  id: string;
  type: 'device' | 'scene';
  targetId: string;
  command: {
    action: 'on' | 'off' | 'setColorTemp' | 'setTemperature' | 'setBrightness';
    value?: number;
  };
}
```

---

## 6. Sequence Diagrams

### Device Control Flow
```
User -> Frontend: Click toggle
Frontend -> Node.js: DEVICE_CONTROL (WebSocket)
Node.js -> Redis: DEVICE_CHANGE (node2java)
Redis -> Java: Message
Java -> Redis: ACTION_EXECUTE (java2node)
Redis -> Node.js: Message
Node.js -> Frontend: DEVICE_UPDATE (WebSocket)
Frontend -> UI: Update display
```

### Voice Command Flow
```
User -> Frontend: Speak voice command
Frontend: Web Speech API recognizes text
Frontend -> Node.js: VOICE_COMMAND (WebSocket)
Node.js: Parse command
Node.js -> Node.js: Update device state
Node.js -> Frontend: DEVICE_UPDATE (WebSocket)
Node.js -> Redis: DEVICE_CHANGE (node2java)
Java: Evaluates rules
```

### Rule Evaluation Flow
```
Device change detected
Node.js -> Redis: DEVICE_CHANGE
Java: Receives message
Java: Evaluates all enabled rules
Java -> Redis: RULE_MATCHED
Redis -> Node.js: Message
Node.js -> Frontend: RULE_TRIGGERED
Java -> Redis: ACTION_EXECUTE
Redis -> Node.js: Message
Node.js -> Frontend: DEVICE_UPDATE
```
