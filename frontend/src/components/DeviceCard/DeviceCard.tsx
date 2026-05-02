import { Device, Command } from '../../types';
import './DeviceCard.css';

interface DeviceCardProps {
  device: Device;
  onCommand: (deviceId: string, command: Command) => void;
}

export function DeviceCard({ device, onCommand }: DeviceCardProps) {
  const handleToggle = () => {
    onCommand(device.id, { action: device.state.on ? 'off' : 'on' });
  };

  const handleColorTempChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onCommand(device.id, { action: 'setColorTemp', value: Number(e.target.value) });
  };

  const handleTemperatureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onCommand(device.id, { action: 'setTemperature', value: Number(e.target.value) });
  };

  const getDeviceIcon = () => {
    switch (device.type) {
      case 'light': return '💡';
      case 'thermostat': return '🌡️';
      case 'switch': return '🔌';
      default: return '📟';
    }
  };

  const getColorTempLabel = (value: number) => {
    if (value <= 4000) return '暖白';
    if (value <= 5000) return '自然白';
    return '冷白';
  };

  return (
    <div className={`device-card ${device.state.on ? 'active' : ''}`}>
      <div className="device-header">
        <span className="device-icon">{getDeviceIcon()}</span>
        <span className="device-name">{device.name}</span>
        <span className="device-room">{device.room}</span>
      </div>

      <div className="device-state">
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={device.state.on}
            onChange={handleToggle}
          />
          <span className="toggle-slider"></span>
        </label>
        <span className="state-label">{device.state.on ? '开启' : '关闭'}</span>
      </div>

      {device.type === 'light' && device.state.on && (
        <div className="device-control">
          <label className="slider-label">
            <span>色温</span>
            <span className="slider-value">
              {device.state.colorTemp}K ({getColorTempLabel(device.state.colorTemp || 4000)})
            </span>
          </label>
          <input
            type="range"
            min="2700"
            max="6500"
            step="100"
            value={device.state.colorTemp || 4000}
            onChange={handleColorTempChange}
            className="slider"
          />
          <div className="slider-range">
            <span>暖白 2700K</span>
            <span>冷白 6500K</span>
          </div>
        </div>
      )}

      {device.type === 'thermostat' && device.state.on && (
        <div className="device-control">
          <label className="slider-label">
            <span>温度</span>
            <span className="slider-value">{device.state.temperature}°C</span>
          </label>
          <input
            type="range"
            min="16"
            max="30"
            step="1"
            value={device.state.temperature || 22}
            onChange={handleTemperatureChange}
            className="slider temperature-slider"
          />
          <div className="slider-range">
            <span>16°C</span>
            <span>30°C</span>
          </div>
        </div>
      )}
    </div>
  );
}
