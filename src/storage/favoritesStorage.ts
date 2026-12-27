import AsyncStorage from '@react-native-async-storage/async-storage';

import type { FavoriteJob } from '../types/job';

export const FAVORITES_STORAGE_KEY = 'favorites:v1';

/** Eski veya bozuk bir kaydın ekranı düşürmemesi için zorunlu alanlar kontrol edilir. */
function isFavoriteJob(value: unknown): value is FavoriteJob {
  if (typeof value !== 'object' || value === null) return false;
  const job = value as Partial<Record<keyof FavoriteJob, unknown>>;
  return (
    typeof job.id === 'number' &&
    [job.title, job.company, job.city, job.workType, job.postedAt, job.savedAt].every(
      (field) => typeof field === 'string',
    ) &&
    (job.status === 'active' || job.status === 'closed')
  );
}

export async function loadFavorites(): Promise<FavoriteJob[]> {
  try {
    const parsed: unknown = JSON.parse((await AsyncStorage.getItem(FAVORITES_STORAGE_KEY)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isFavoriteJob) : [];
  } catch {
    return [];
  }
}

let lastWrite: Promise<void> = Promise.resolve();

/** Yazmalar sıraya alınır; böylece art arda değişikliklerde diskte en son liste kalır. */
export function saveFavorites(favorites: FavoriteJob[]): Promise<void> {
  const write = lastWrite.then(() =>
    AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites)),
  );
  lastWrite = write.catch(() => undefined);
  return write;
}
