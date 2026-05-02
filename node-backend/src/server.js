import express from 'express';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { DeviceManager } from './deviceManager.js';
import { RedisMQ } from './redisMQ.js';

const PORT = 4000;
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = process.env.REDIS_PORT || 6379;

const app = express();
app.use(express.json());

const deviceManager = new DeviceManager();
const redisMQ = new RedisMQ(REDIS_HOST, REDIS_PORT);

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);
  console.log('Client connected. Total:', clients.size);

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());
      handleWSMessage(ws, message);
    } catch (error) {
      console.error('Failed to parse message:', error);
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    console.log('Client disconnected. Total:', clients.size);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
    clients.delete(ws);
  });
});

function handleWSMessage(ws, message) {
  switch (message.type) {
    case 'SUBSCRIBE':
      console.log('Client subscribed to:', message.topics);
      break;

    case 'DEVICE_CONTROL':
      handleDeviceControl(message.deviceId, message.command);
      break;

    case 'VOICE_COMMAND':
      handleVoiceCommand(message.text);
      break;

    case 'SCENE_TRIGGER':
      handleSceneTrigger(message.sceneName);
      break;

    default:
      console.log('Unknown message type:', message.type);
  }
}

function handleDeviceControl(deviceId, command) {
  const device = deviceManager.updateDevice(deviceId, command);
  if (device) {
    broadcastToAll({
      type: 'DEVICE_UPDATE',
      deviceId,
      state: device.state,
    });
    redisMQ.publishToJava({
      type: 'DEVICE_CHANGE',
      payload: { deviceId, command, device },
      timestamp: Date.now(),
    });
  }
}

function handleVoiceCommand(text) {
  console.log('Voice command received:', text);
  const parsed = parseVoiceCommand(text);
  if (parsed) {
    handleDeviceControl(parsed.deviceId, parsed.command);
  }
}

function parseVoiceCommand(text) {
  const devices = deviceManager.getAllDevices();
  const lowerText = text.toLowerCase();

  for (const device of devices) {
    if (lowerText.includes(device.name.toLowerCase()) || lowerText.includes(device.room.toLowerCase())) {
      if (lowerText.includes('打开') || lowerText.includes('开')) {
        return { deviceId: device.id, command: { action: 'on' } };
      }
      if (lowerText.includes('关闭') || lowerText.includes('关')) {
        return { deviceId: device.id, command: { action: 'off' } };
      }

      const tempMatch = lowerText.match(/(\d+)[度°]c?/);
      if (tempMatch && device.type === 'thermostat') {
        const temp = Math.max(16, Math.min(30, Number(tempMatch[1])));
        return { deviceId: device.id, command: { action: 'setTemperature', value: temp } };
      }
    }
  }
  return null;
}

function handleSceneTrigger(sceneName) {
  console.log('Scene triggered:', sceneName);
  const sceneConfigs = {
    away: {
      deviceUpdates: [
        { deviceId: 'light-1', command: { action: 'off' } },
        { deviceId: 'light-2', command: { action: 'off' } },
        { deviceId: 'light-3', command: { action: 'off' } },
        { deviceId: 'thermo-1', command: { action: 'off' } },
        { deviceId: 'thermo-2', command: { action: 'off' } },
        { deviceId: 'switch-1', command: { action: 'off' } },
      ],
    },
    home: {
      deviceUpdates: [
        { deviceId: 'light-1', command: { action: 'on' } },
        { deviceId: 'light-2', command: { action: 'on' } },
        { deviceId: 'thermo-1', command: { action: 'on' } },
        { deviceId: 'thermo-1', command: { action: 'setTemperature', value: 22 } },
      ],
    },
    sleep: {
      deviceUpdates: [
        { deviceId: 'light-1', command: { action: 'off' } },
        { deviceId: 'light-2', command: { action: 'off' } },
        { deviceId: 'light-3', command: { action: 'off' } },
        { deviceId: 'thermo-2', command: { action: 'on' } },
        { deviceId: 'thermo-2', command: { action: 'setTemperature', value: 26 } },
      ],
    },
  };

  const config = sceneConfigs[sceneName];
  if (config) {
    config.deviceUpdates.forEach(({ deviceId, command }) => {
      handleDeviceControl(deviceId, command);
    });

    broadcastToAll({
      type: 'SCENE_ACTIVATED',
      sceneName,
    });
  }
}

function broadcastToAll(message) {
  const data = JSON.stringify(message);
  clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(data);
    }
  });
}

app.get('/api/devices', (req, res) => {
  res.json(deviceManager.getAllDevices());
});

app.put('/api/devices/:id', (req, res) => {
  const { id } = req.params;
  const command = req.body;
  const device = deviceManager.updateDevice(id, command);

  if (device) {
    broadcastToAll({
      type: 'DEVICE_UPDATE',
      deviceId: id,
      state: device.state,
    });
    redisMQ.publishToJava({
      type: 'DEVICE_CHANGE',
      payload: { deviceId: id, command, device },
      timestamp: Date.now(),
    });
    res.json(device);
  } else {
    res.status(404).json({ error: 'Device not found' });
  }
});

app.post('/api/scenes/:name', (req, res) => {
  const { name } = req.params;
  handleSceneTrigger(name);
  res.json({ success: true, scene: name });
});

app.get('/api/rules', (req, res) => {
  res.json(deviceManager.getRules());
});

app.post('/api/rules', (req, res) => {
  const rule = req.body;
  const savedRule = deviceManager.saveRule(rule);
  redisMQ.publishToJava({
    type: 'RULE_SAVED',
    payload: { rule },
    timestamp: Date.now(),
  });
  res.json(savedRule);
});

app.delete('/api/rules/:id', (req, res) => {
  const { id } = req.params;
  deviceManager.deleteRule(id);
  res.json({ success: true });
});

redisMQ.onMessage((message) => {
  console.log('Message from Java:', message);
  switch (message.type) {
    case 'ACTION_EXECUTE':
      message.payload.actions.forEach((action) => {
        if (action.type === 'device') {
          handleDeviceControl(action.targetId, action.command);
        }
      });
      break;

    case 'RULE_MATCHED':
      broadcastToAll({
        type: 'RULE_TRIGGERED',
        ruleId: message.payload.ruleId,
        actions: message.payload.actions,
      });
      break;

    case 'SCENE_ACTIVATE':
      handleSceneTrigger(message.payload.sceneName);
      break;
  }
});

server.listen(PORT, () => {
  console.log(`Smart Home Node.js server running on port ${PORT}`);
  console.log(`WebSocket available at ws://localhost:${PORT}/ws`);
});
