const fs = require('fs');
const path = require('path');

class DeviceManager {
  constructor() {
    this.devices = new Map();
    this.rules = [];
    this.initializeDevices();
    this.loadRules();
  }

  initializeDevices() {
    const initialDevices = [
      { id: 'light-1', name: '客厅灯', type: 'light', room: '客厅', state: { on: true, colorTemp: 4000 } },
      { id: 'light-2', name: '卧室灯', type: 'light', room: '卧室', state: { on: false, colorTemp: 3000 } },
      { id: 'light-3', name: '厨房灯', type: 'light', room: '厨房', state: { on: true, colorTemp: 5000 } },
      { id: 'thermo-1', name: '客厅空调', type: 'thermostat', room: '客厅', state: { on: true, temperature: 24 } },
      { id: 'thermo-2', name: '卧室空调', type: 'thermostat', room: '卧室', state: { on: false, temperature: 22 } },
      { id: 'switch-1', name: '电视', type: 'switch', room: '客厅', state: { on: false } },
    ];

    initialDevices.forEach((device) => {
      this.devices.set(device.id, device);
    });
  }

  loadRules() {
    try {
      const rulesPath = path.join(process.cwd(), 'data', 'rules.json');
      if (fs.existsSync(rulesPath)) {
        const data = fs.readFileSync(rulesPath, 'utf8');
        this.rules = JSON.parse(data);
      }
    } catch (error) {
      console.error('Failed to load rules:', error);
      this.rules = [];
    }
  }

  saveRulesToFile() {
    try {
      const dataDir = path.join(process.cwd(), 'data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const rulesPath = path.join(dataDir, 'rules.json');
      fs.writeFileSync(rulesPath, JSON.stringify(this.rules, null, 2));
    } catch (error) {
      console.error('Failed to save rules:', error);
    }
  }

  getAllDevices() {
    return Array.from(this.devices.values());
  }

  getDevice(id) {
    return this.devices.get(id);
  }

  updateDevice(id, command) {
    const device = this.devices.get(id);
    if (!device) return null;

    const newState = { ...device.state };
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

    device.state = newState;
    return device;
  }

  getRules() {
    return this.rules;
  }

  saveRule(rule) {
    const index = this.rules.findIndex((r) => r.id === rule.id);
    if (index >= 0) {
      this.rules[index] = rule;
    } else {
      this.rules.push(rule);
    }
    this.saveRulesToFile();
    return rule;
  }

  deleteRule(id) {
    this.rules = this.rules.filter((r) => r.id !== id);
    this.saveRulesToFile();
  }
}

export { DeviceManager };
