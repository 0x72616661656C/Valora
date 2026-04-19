const RAW_API_BASE = process.env.EXPO_PUBLIC_ADMIN_API_URL ?? 'https://valora.rafaew.tech/api';

export const API_BASE_URL = RAW_API_BASE.replace(/\/$/, '');

export const WS_URL = process.env.EXPO_PUBLIC_WS_URL ?? 'wss://valora-ws.rafaew.tech';
