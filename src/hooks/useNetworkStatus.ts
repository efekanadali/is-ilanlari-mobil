import { useNetInfo } from '@react-native-community/netinfo';

export function useNetworkStatus(): { isOffline: boolean } {
  const { isConnected, isInternetReachable } = useNetInfo();
  // Değerler ilk ölçüme kadar null'dır; bu, çevrimdışı olunduğu anlamına gelmez.
  return { isOffline: isConnected === false || isInternetReachable === false };
}
