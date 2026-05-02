import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { Device, Command } from '../../types';
import './VoiceControl.css';

interface VoiceControlProps {
  devices: Device[];
  onCommand: (deviceId: string, command: Command) => void;
}

interface ParsedCommand {
  deviceId: string;
  command: Command;
}

function parseVoiceCommand(text: string, devices: Device[]): ParsedCommand | null {
  const lowerText = text.toLowerCase();
  const device = devices.find(d =>
    lowerText.includes(d.name.toLowerCase()) ||
    lowerText.includes(d.room.toLowerCase())
  );

  if (!device) return null;

  if (lowerText.includes('打开') || lowerText.includes('开') || lowerText.includes('开启')) {
    return { deviceId: device.id, command: { action: 'on' } };
  }

  if (lowerText.includes('关闭') || lowerText.includes('关') || lowerText.includes('关掉')) {
    return { deviceId: device.id, command: { action: 'off' } };
  }

  const tempMatch = lowerText.match(/(\d+)[度°]C?/);
  if (tempMatch && device.type === 'thermostat') {
    const temp = Math.max(16, Math.min(30, Number(tempMatch[1])));
    return { deviceId: device.id, command: { action: 'setTemperature', value: temp } };
  }

  if (lowerText.includes('色温')) {
    if (lowerText.includes('暖') || lowerText.includes('低')) {
      return { deviceId: device.id, command: { action: 'setColorTemp', value: 2700 } };
    }
    if (lowerText.includes('冷') || lowerText.includes('高')) {
      return { deviceId: device.id, command: { action: 'setColorTemp', value: 6500 } };
    }
  }

  return null;
}

export function VoiceControl({ devices, onCommand }: VoiceControlProps) {
  const handleCommand = (text: string) => {
    const parsed = parseVoiceCommand(text, devices);
    if (parsed) {
      onCommand(parsed.deviceId, parsed.command);
    }
  };

  const { isListening, transcript, startListening, stopListening, isSupported } = useSpeechRecognition(handleCommand);

  if (!isSupported) {
    return (
      <div className="voice-control">
        <div className="voice-error">
          您的浏览器不支持语音识别功能
        </div>
      </div>
    );
  }

  return (
    <div className="voice-control">
      <div className="voice-status">
        {isListening ? (
          <div className="voice-animation">
            <span className="voice-icon listening">🎤</span>
            <span className="voice-label">正在聆听...</span>
          </div>
        ) : (
          <div className="voice-idle">
            <span className="voice-icon">🎙️</span>
            <span className="voice-label">语音控制</span>
          </div>
        )}
      </div>

      {transcript && (
        <div className="voice-transcript">
          <span className="transcript-label">识别结果：</span>
          <span className="transcript-text">{transcript}</span>
        </div>
      )}

      <button
        className={`voice-button ${isListening ? 'listening' : ''}`}
        onClick={isListening ? stopListening : startListening}
      >
        {isListening ? '停止' : '开始语音'}
      </button>

      <div className="voice-hints">
        <p>语音指令示例：</p>
        <ul>
          <li>"打开客厅灯"</li>
          <li>"关闭卧室灯"</li>
          <li>"设置温度 25 度"</li>
          <li>"色温调暖一点"</li>
        </ul>
      </div>
    </div>
  );
}
