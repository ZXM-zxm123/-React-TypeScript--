import { Device, Rule, SceneName, Command } from '../types';

const API_BASE = 'http://localhost:4000/api';

export const api = {
  async getDevices(): Promise<Device[]> {
    const response = await fetch(`${API_BASE}/devices`);
    if (!response.ok) throw new Error('Failed to fetch devices');
    return response.json();
  },

  async updateDevice(deviceId: string, command: Command): Promise<Device> {
    const response = await fetch(`${API_BASE}/devices/${deviceId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
    });
    if (!response.ok) throw new Error('Failed to update device');
    return response.json();
  },

  async triggerScene(sceneName: SceneName): Promise<void> {
    const response = await fetch(`${API_BASE}/scenes/${sceneName}`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Failed to trigger scene');
  },

  async getRules(): Promise<Rule[]> {
    const response = await fetch(`${API_BASE}/rules`);
    if (!response.ok) throw new Error('Failed to fetch rules');
    return response.json();
  },

  async saveRule(rule: Rule): Promise<Rule> {
    const response = await fetch(`${API_BASE}/rules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rule),
    });
    if (!response.ok) throw new Error('Failed to save rule');
    return response.json();
  },

  async deleteRule(ruleId: string): Promise<void> {
    const response = await fetch(`${API_BASE}/rules/${ruleId}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete rule');
  },
};
