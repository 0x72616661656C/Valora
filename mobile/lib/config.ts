const RAW_API_BASE = process.env.EXPO_PUBLIC_ADMIN_API_URL ?? 'https://valora-one-phi.vercel.app/api';

export const API_BASE_URL = RAW_API_BASE.replace(/\/$/, '');

function deriveWsUrlFromApi(apiBaseUrl: string) {
  const withoutApi = apiBaseUrl.replace(/\/api$/, '');
  const normalized = withoutApi.replace(/\/$/, '');

  const isHttps = normalized.startsWith('https://');
  const protocol = isHttps ? 'wss://' : 'ws://';

  const hostAndPort = normalized.replace(/^https?:\/\//, '');
  const host = hostAndPort.replace(/:\d+$/, '');

  return `${protocol}${host}:3001`;
}

export const WS_URL = process.env.EXPO_PUBLIC_WS_URL ?? deriveWsUrlFromApi(API_BASE_URL);
