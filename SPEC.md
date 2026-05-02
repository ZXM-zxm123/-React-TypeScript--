# Smart Home System Specification

## 1. 项目概述

### 项目名称
SmartHome - 智能家居控制系统

### 项目结构
```
smart-home/
├── frontend/           # React + TypeScript 前端
├── node-backend/       # Node.js 后端服务
└── java-backend/       # Java 规则引擎服务
```

### 核心功能
- 设备卡片展示与控制（开关、色温调节、温度滑块）
- 语音识别控制（Web Speech API）
- 拖拽式规则引擎界面
- 场景模式（离家、回家、睡眠）
- WebSocket 实时状态推送
- Redis 消息队列通信

---

## 2. 前端规格 (frontend/)

### 2.1 技术栈
- React 18 + TypeScript
- Vite (构建工具)
- @dnd-kit (拖拽库)
- WebSocket API
- Web Speech API

### 2.2 页面结构
```
src/
├── components/
│   ├── DeviceCard/        # 设备卡片组件
│   ├── VoiceControl/       # 语音识别组件
│   ├── RuleEngine/         # 规则引擎拖拽界面
│   ├── SceneMode/          # 场景模式组件
│   └── Dashboard/          # 主仪表盘
├── hooks/
│   ├── useWebSocket.ts     # WebSocket 连接
│   ├── useSpeechRecognition.ts  # 语音识别
│   └── useLocalStorage.ts   # 本地存储
├── services/
│   └── api.ts              # API 调用
├── types/
│   └── index.ts            # 类型定义
└── App.tsx
```

### 2.3 设备卡片功能
- **开关控制**: Toggle switch
- **色温调节**: 滑块 2700K-6500K
- **温度控制**: 滑块 16°C-30°C
- 实时状态显示
- 设备名称和图标

### 2.4 语音控制
- 浏览器原生 Web Speech API
- 指令关键词: "打开", "关闭", "调高", "调低", "色温", "温度"
- 设备名称识别
- 实时语音转文字显示

### 2.5 规则引擎
- 条件块拖拽 (时间、设备状态、传感器)
- 动作块拖拽 (设备操作、场景切换)
- 连接线表示逻辑关系 (且/或)
- 规则保存到本地存储

### 2.6 场景模式
- 离家模式 (Away)
- 回家模式 (Home)
- 睡眠模式 (Sleep)
- 一键触发规则执行

---

## 3. Node.js 后端规格 (node-backend/)

### 3.1 技术栈
- Node.js 18+
- Express.js
- ws (WebSocket)
- ioredis (Redis 客户端)
- Node.js 内置 http 模块

### 3.2 API 接口
```
GET  /api/devices          # 获取所有设备
PUT  /api/devices/:id      # 更新设备状态
POST /api/scenes/:name     # 触发场景
GET  /api/rules            # 获取规则列表
POST /api/rules            # 创建规则
WS   /ws                   # WebSocket 连接
```

### 3.3 WebSocket 消息格式
```typescript
// 设备状态更新广播
{
  type: 'DEVICE_UPDATE',
  deviceId: string,
  state: DeviceState
}

// 场景切换通知
{
  type: 'SCENE_ACTIVATED',
  sceneName: string
}

// 规则触发通知
{
  type: 'RULE_TRIGGERED',
  ruleId: string,
  actions: Action[]
}
```

---

## 4. Java 后端规格 (java-backend/)

### 4.1 技术栈
- Java 17
- Spring Boot 3.x
- Spring Data Redis
- Jedis/Lettuce (Redis 客户端)
- Jackson (JSON 处理)

### 4.2 核心模块
```
src/main/java/com/smarthome/
├── controller/
│   └── RuleController.java      # 规则管理 API
├── service/
│   ├── RuleEvaluationService.java  # 规则评估引擎
│   └── MessageQueueService.java     # Redis MQ 服务
├── model/
│   ├── Rule.java                 # 规则模型
│   ├── Condition.java           # 条件模型
│   └── Action.java              # 动作模型
├── engine/
│   └── RuleEngine.java          # Drools 规则引擎封装
└── config/
    └── RedisConfig.java         # Redis 配置
```

### 4.3 规则评估流程
1. 接收 Node.js 发送的设备状态变更
2. 匹配所有相关规则条件
3. 评估条件表达式
4. 触发满足条件的动作
5. 通过 Redis MQ 通知 Node.js

---

## 5. 通信协议

### 5.1 Node.js <-> Java 通信 (Redis MQ)

**Node.js 发送到 Java:**
```
Channel: smarthome:node2java
Message: {
  type: 'DEVICE_CHANGE' | 'TRIGGER_RULE' | 'EVALUATE_RULES',
  payload: object,
  timestamp: long
}
```

**Java 发送到 Node.js:**
```
Channel: smarthome:java2node
Message: {
  type: 'ACTION_EXECUTE' | 'RULE_MATCHED' | 'SCENE_ACTIVATE',
  payload: object,
  timestamp: long
}
```

### 5.2 WebSocket 消息协议

```typescript
// 客户端 -> 服务器
{ type: 'SUBSCRIBE', topics: ['devices', 'scenes'] }
{ type: 'DEVICE_CONTROL', deviceId: string, command: Command }
{ type: 'VOICE_COMMAND', text: string }

// 服务器 -> 客户端
{ type: 'DEVICE_STATE', deviceId: string, state: DeviceState }
{ type: 'SCENE_STATE', sceneName: string, active: boolean }
{ type: 'RULE_RESULT', ruleId: string, success: boolean }
```

---

## 6. 本地存储结构

```typescript
// localStorage keys
'smarthome:devices'     // 设备列表和状态
'smarthome:rules'        // 用户自定义规则
'smarthome:scenes'       // 场景配置
'smarthome:settings'     // 用户设置
```

---

## 7. 数据模型

### 7.1 设备模型
```typescript
interface Device {
  id: string;
  name: string;
  type: 'light' | 'thermostat' | 'switch';
  room: string;
  state: {
    on: boolean;
    colorTemp?: number;    // 2700-6500
    temperature?: number;   // 16-30
    brightness?: number;    // 0-100
  };
}
```

### 7.2 规则模型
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
  type: 'time' | 'device' | 'presence';
  operator: 'equals' | 'greaterThan' | 'lessThan' | 'between';
  value: any;
}

interface Action {
  type: 'device' | 'scene';
  targetId: string;
  command: Command;
}
```

---

## 8. 验收标准

### 8.1 前端
- [ ] 设备卡片正确显示开关状态
- [ ] 色温滑块范围 2700K-6500K
- [ ] 温度滑块范围 16°C-30°C
- [ ] 语音识别能正确解析中文指令
- [ ] 拖拽式规则引擎可正常创建规则
- [ ] 场景模式一键切换
- [ ] 数据持久化到 localStorage

### 8.2 Node.js 后端
- [ ] WebSocket 连接稳定
- [ ] 设备状态实时推送
- [ ] Redis 消息正确收发
- [ ] RESTful API 正常工作

### 8.3 Java 后端
- [ ] 规则评估逻辑正确
- [ ] Redis MQ 消息收发
- [ ] 与 Node.js 通信正常

### 8.4 集成
- [ ] 三端联调正常
- [ ] 规则触发动作正确执行
- [ ] 场景切换影响设备状态
