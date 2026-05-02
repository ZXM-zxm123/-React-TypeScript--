import { useState, useCallback, useEffect } from 'react';
import { DeviceCard } from '../DeviceCard/DeviceCard';
import { VoiceControl } from '../VoiceControl/VoiceControl';
import { SceneMode } from '../SceneMode/SceneMode';
import { RuleEngine } from '../RuleEngine/RuleEngine';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { Device, Command, Rule, SceneName, WSMessage, DeviceUpdateMessage, SceneActivatedMessage } from '../../types';
import './Dashboard.css';

const INITIAL_DEVICES: Device[] = [
  { id: 'light-1', name: '客厅灯', type: 'light', room: '客厅', state: { on: true, colorTemp: 4000 } },
  { id: 'light-2', name: '卧室灯', type: 'light', room: '卧室', state: { on: false, colorTemp: 3000 } },
  { id: 'light-3', name: '厨房灯', type: 'light', room: '厨房', state: { on: true, colorTemp: 5000 } },
  { id: 'thermo-1', name: '客厅空调', type: 'thermostat', room: '客厅', state: { on: true, temperature: 24 } },
  { id: 'thermo-2', name: '卧室空调', type: 'thermostat', room: '卧室', state: { on: false, temperature: 22 } },
  { id: 'switch-1', name: '电视', type: 'switch', room: '客厅', state: { on: false } },
];

const SCENE_CONFIGS: Record<SceneName, { deviceUpdates: { deviceId: string; command: Command }[] }> = {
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

export function Dashboard() {
  const [devices, setDevices] = useLocalStorage<Device[]>('smarthome:devices', INITIAL_DEVICES);
  const [rules, setRules] = useLocalStorage<Rule[]>('smarthome:rules', []);
  const [activeScene, setActiveScene] = useState<SceneName | null>(null);
  const [activeTab, setActiveTab] = useState<'devices' | 'rules'>('devices');

  const handleWSMessage = useCallback((message: WSMessage) => {
    switch (message.type) {
      case 'DEVICE_UPDATE': {
        const msg = message as DeviceUpdateMessage;
        setDevices((prev) =>
          prev.map((d) => (d.id === msg.deviceId ? { ...d, state: msg.state } : d))
        );
        break;
      }
      case 'SCENE_ACTIVATED': {
        const msg = message as SceneActivatedMessage;
        setActiveScene(msg.sceneName);
        break;
      }
    }
  }, [setDevices]);

  const { isConnected, sendMessage } = useWebSocket(handleWSMessage);

  useEffect(() => {
    const storedDevices = localStorage.getItem('smarthome:devices');
    if (storedDevices) {
      try {
        const parsed = JSON.parse(storedDevices);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setDevices(parsed);
        }
      } catch {}
    }
  }, [setDevices]);

  const handleDeviceCommand = useCallback((deviceId: string, command: Command) => {
    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== deviceId) return d;
        const newState = { ...d.state };
        switch (command.action) {
          case 'on':
            newState.on = true;
            break;
          case 'off':
            newState.on = false;
            break;
          case 'setColorTemp':
            newState.colorTemp = command.value;
            break;
          case 'setTemperature':
            newState.temperature = command.value;
            break;
          case 'setBrightness':
            newState.brightness = command.value;
            break;
        }
        return { ...d, state: newState };
      })
    );

    sendMessage({
      type: 'DEVICE_CONTROL',
      deviceId,
      command,
    });
  }, [setDevices, sendMessage]);

  const handleSceneChange = useCallback((scene: SceneName) => {
    setActiveScene(scene);
    const config = SCENE_CONFIGS[scene];
    config.deviceUpdates.forEach(({ deviceId, command }) => {
      handleDeviceCommand(deviceId, command);
    });

    sendMessage({
      type: 'SCENE_TRIGGER',
      sceneName: scene,
    });
  }, [handleDeviceCommand, sendMessage]);

  const handleSaveRule = useCallback((rule: Rule) => {
    setRules((prev) => {
      const existing = prev.findIndex((r) => r.id === rule.id);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = rule;
        return updated;
      }
      return [...prev, rule];
    });
  }, [setRules]);

  const handleDeleteRule = useCallback((ruleId: string) => {
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
  }, [setRules]);

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>🏠 智能家居控制</h1>
        <div className="connection-status">
          <span className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`}></span>
          <span>{isConnected ? '已连接' : '未连接'}</span>
        </div>
      </header>

      <nav className="dashboard-nav">
        <button
          className={`nav-btn ${activeTab === 'devices' ? 'active' : ''}`}
          onClick={() => setActiveTab('devices')}
        >
          设备控制
        </button>
        <button
          className={`nav-btn ${activeTab === 'rules' ? 'active' : ''}`}
          onClick={() => setActiveTab('rules')}
        >
          规则引擎
        </button>
      </nav>

      <main className="dashboard-content">
        <div className="content-grid">
          <section className="main-section">
            {activeTab === 'devices' ? (
              <>
                <div className="section-header">
                  <h2>设备列表</h2>
                </div>
                <div className="devices-grid">
                  {devices.map((device) => (
                    <DeviceCard key={device.id} device={device} onCommand={handleDeviceCommand} />
                  ))}
                </div>
              </>
            ) : (
              <RuleEngine
                devices={devices}
                rules={rules}
                onSaveRule={handleSaveRule}
                onDeleteRule={handleDeleteRule}
              />
            )}
          </section>

          <aside className="sidebar">
            <VoiceControl devices={devices} onCommand={handleDeviceCommand} />
            <SceneMode activeScene={activeScene} onSceneChange={handleSceneChange} />
          </aside>
        </div>
      </main>
    </div>
  );
}
