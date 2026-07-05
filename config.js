import fs from 'fs';
import path from 'path';
import os from 'os';

const CONFIG_FILE = path.join(os.homedir(), '.google-news-cli.json');

const DEFAULT_CONFIG = {
  language: 'en',
  country: 'US',
  limit: 15,
};

export function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const data = fs.readFileSync(CONFIG_FILE, 'utf-8');
      return { ...DEFAULT_CONFIG, ...JSON.parse(data) };
    }
  } catch (err) {
    // Fallback to default config on error
  }
  return { ...DEFAULT_CONFIG };
}

export function saveConfig(config) {
  try {
    const current = loadConfig();
    const updated = { ...current, ...config };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(updated, null, 2), 'utf-8');
    return true;
  } catch (err) {
    return false;
  }
}
