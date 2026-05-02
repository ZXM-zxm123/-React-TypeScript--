# Smart Home System

智能家居控制系统 - 包含前端 React + TypeScript、Node.js 后端和 Java 后端。

## 项目结构

```
smart-home/
├── frontend/           # React + TypeScript 前端应用
├── node-backend/        # Node.js WebSocket 服务器
└── java-backend/        # Java 规则引擎服务
```

## 功能特性

### 前端 (frontend)
- 设备卡片展示（开关、色温调节 2700K-6500K、温度滑块 16°C-30°C）
- 语音识别控制（Web Speech API）
- 拖拽式规则引擎界面
- 场景模式（离家、回家、睡眠）
- WebSocket 实时状态更新
- localStorage 本地存储

### Node.js 后端 (node-backend)
- WebSocket 实时通信
- 设备状态管理
- RESTful API 接口
- Redis 消息队列发布

### Java 后端 (java-backend)
- 规则评估引擎
- 条件表达式解析（时间、设备状态、在家状态）
- Redis 消息队列订阅
- 触发动作执行

## 通信协议

详见 [COMMUNICATION_PROTOCOL.md](COMMUNICATION_PROTOCOL.md)

## 快速开始

### 1. 启动 Redis

确保 Redis 服务运行在 localhost:6379

### 2. 启动 Java 后端

```bash
cd java-backend
./mvnw spring-boot:run
# 或使用 Maven
mvn spring-boot:run
```

Java 后端运行在 http://localhost:5000

### 3. 启动 Node.js 后端

```bash
cd node-backend
npm install
npm start
```

Node.js 后端运行在 http://localhost:4000

### 4. 启动前端

```bash
cd frontend
npm install
npm run dev
```

前端运行在 http://localhost:3000

## 技术栈

### 前端
- React 18 + TypeScript
- Vite
- @dnd-kit (拖拽库)
- WebSocket API
- Web Speech API

### Node.js
- Express.js
- ws (WebSocket)
- ioredis (Redis)

### Java
- Spring Boot 3.x
- Spring Data Redis
- Jackson

## API 接口

### Node.js (Port 4000)

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/devices | 获取所有设备 |
| PUT | /api/devices/:id | 更新设备状态 |
| POST | /api/scenes/:name | 触发场景 |
| GET | /api/rules | 获取规则列表 |
| POST | /api/rules | 创建规则 |
| DELETE | /api/rules/:id | 删除规则 |

### Java (Port 5000)

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/rules | 获取所有规则 |
| POST | /api/rules | 保存规则 |
| DELETE | /api/rules/:id | 删除规则 |
| POST | /api/rules/evaluate | 评估所有规则 |
| POST | /api/rules/trigger/:id | 触发指定规则 |
