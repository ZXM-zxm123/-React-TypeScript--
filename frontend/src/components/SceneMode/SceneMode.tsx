import { SceneName } from '../../types';
import './SceneMode.css';

interface Scene {
  name: SceneName;
  label: string;
  icon: string;
  description: string;
}

const SCENES: Scene[] = [
  { name: 'away', label: '离家', icon: '🚗', description: '关闭所有设备，启动安防模式' },
  { name: 'home', label: '回家', icon: '🏠', description: '开启灯光，调节室温' },
  { name: 'sleep', label: '睡眠', icon: '🌙', description: '关闭灯光，调低温度' },
];

interface SceneModeProps {
  activeScene: SceneName | null;
  onSceneChange: (scene: SceneName) => void;
}

export function SceneMode({ activeScene, onSceneChange }: SceneModeProps) {
  return (
    <div className="scene-mode">
      <h2 className="scene-title">场景模式</h2>
      <div className="scene-list">
        {SCENES.map((scene) => (
          <button
            key={scene.name}
            className={`scene-item ${activeScene === scene.name ? 'active' : ''}`}
            onClick={() => onSceneChange(scene.name)}
          >
            <span className="scene-icon">{scene.icon}</span>
            <span className="scene-label">{scene.label}</span>
            <span className="scene-desc">{scene.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
