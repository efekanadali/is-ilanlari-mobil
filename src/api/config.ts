import Constants from 'expo-constants';
import { Platform, type TurboModule, TurboModuleRegistry } from 'react-native';

const API_PORT = 3000;

interface SourceCodeModule extends TurboModule {
  getConstants: () => { scriptURL?: string | null };
}

interface ApiUrlSources {
  envUrl?: string;
  /** Geliştirme sunucusunun adresini taşıyabilen değerler, öncelik sırasıyla. */
  devServerUris: readonly (string | null | undefined)[];
  platform: string;
}

/**
 * "192.168.1.20:8081" veya "exp://192.168.1.20:8081/--/" → "192.168.1.20".
 * Tünel adresleri API portunu taşımadığı, localhost ise telefonun kendisi olduğu için elenir.
 */
function extractLanHost(uri: string | null | undefined): string | null {
  const host = uri?.replace(/^[a-z][a-z\d+.-]*:\/\//i, '').split(/[/:?]/)[0];
  if (!host || !/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return null;
  return host.startsWith('127.') || host === '0.0.0.0' ? null : host;
}

export function resolveApiBaseUrl({ envUrl, devServerUris, platform }: ApiUrlSources): string {
  const explicitUrl = envUrl?.trim();
  if (explicitUrl) return explicitUrl.replace(/\/+$/, '');

  for (const uri of devServerUris) {
    const host = extractLanHost(uri);
    if (host) return `http://${host}:${API_PORT}`;
  }

  // Android emülatöründe localhost emülatörün kendisidir; bilgisayara 10.0.2.2 ile ulaşılır.
  return platform === 'android'
    ? `http://10.0.2.2:${API_PORT}`
    : `http://localhost:${API_PORT}`;
}

export const API_BASE_URL = resolveApiBaseUrl({
  envUrl: process.env.EXPO_PUBLIC_API_URL,
  // Expo Go sürümüne göre bazıları boş gelebilir; ilk geçerli yerel ağ adresi kullanılır.
  devServerUris: [
    Constants.expoConfig?.hostUri,
    Constants.expoGoConfig?.debuggerHost,
    Constants.linkingUri,
    TurboModuleRegistry.get<SourceCodeModule>('SourceCode')?.getConstants().scriptURL,
  ],
  platform: Platform.OS,
});

if (__DEV__ && process.env.NODE_ENV !== 'test') {
  console.log('[API] Base URL:', API_BASE_URL);
}

/** API kısa aramalara 2,5 saniyede cevap verir; sınır bunun rahatça üzerinde tutulur. */
export const REQUEST_TIMEOUT_MS = 10_000;
