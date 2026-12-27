import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 3000;

interface ApiUrlSources {
  envUrl?: string;
  hostUri?: string;
  platform: string;
}

/** "192.168.1.20:8081" → "192.168.1.20". Tünel adresleri API portunu taşımadığı için elenir. */
function extractHost(hostUri: string | undefined): string | null {
  const host = hostUri?.replace(/^[a-z]+:\/\//i, '').split(/[/:]/)[0];
  if (!host) return null;
  const isIpAddress = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  const isLoopback = host.startsWith('127.');
  return isIpAddress && !isLoopback ? host : null;
}

export function resolveApiBaseUrl({ envUrl, hostUri, platform }: ApiUrlSources): string {
  const explicitUrl = envUrl?.trim();
  if (explicitUrl) return explicitUrl.replace(/\/+$/, '');

  const host = extractHost(hostUri);
  if (host) return `http://${host}:${API_PORT}`;

  // Android emülatöründe localhost emülatörün kendisidir; bilgisayara 10.0.2.2 ile ulaşılır.
  return platform === 'android'
    ? `http://10.0.2.2:${API_PORT}`
    : `http://localhost:${API_PORT}`;
}

export const API_BASE_URL = resolveApiBaseUrl({
  envUrl: process.env.EXPO_PUBLIC_API_URL,
  hostUri: Constants.expoConfig?.hostUri,
  platform: Platform.OS,
});

/** API kısa aramalara 2,5 saniyede cevap verir; sınır bunun rahatça üzerinde tutulur. */
export const REQUEST_TIMEOUT_MS = 10_000;
