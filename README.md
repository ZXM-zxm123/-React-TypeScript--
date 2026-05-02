# -React-TypeScript--
前端 React + TypeScript 展示设备卡片（开关、色温调节、温度滑块），支持语音识别（浏览器 Web Speech API）转换为控制指令。规则引擎界面为拖拽式（如“如果时间=18:00 且 有人在家，则打开客厅灯”）。Node.js 负责设备状态管理、WebSocket 实时推送、用户会话。Java 服务接收规则定义，评估规则并触发动作，通过消息队列（Redis）与 Node.js 通信。实现场景模式（离家、回家、睡眠）。本地保存用户自定义规则和设备状态。输出前端、Node.js、Java 三端代码及通信协议。
