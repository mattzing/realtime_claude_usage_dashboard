import 'dotenv/config';

export const config = {
  apiKey: process.env.ANTHROPIC_ADMIN_API_KEY || '',
  port: parseInt(process.env.PORT || '3456', 10),
  refreshInterval: parseInt(process.env.REFRESH_INTERVAL_SECONDS || '60', 10),
  anthropicBaseUrl: 'https://api.anthropic.com',
  anthropicVersion: '2023-06-01',
};

export function validateConfig(): { valid: boolean; error?: string } {
  if (!config.apiKey) {
    return { valid: false, error: 'ANTHROPIC_ADMIN_API_KEY is not set. Copy .env.example to .env and add your admin API key.' };
  }
  if (!config.apiKey.startsWith('sk-ant-admin')) {
    return { valid: false, error: 'ANTHROPIC_ADMIN_API_KEY must start with "sk-ant-admin". You need an Admin API key, not a regular API key.' };
  }
  return { valid: true };
}
