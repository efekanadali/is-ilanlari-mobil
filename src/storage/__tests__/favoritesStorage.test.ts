import AsyncStorage from '@react-native-async-storage/async-storage';

import type { FavoriteJob } from '../../types/job';
import { FAVORITES_STORAGE_KEY, loadFavorites, saveFavorites } from '../favoritesStorage';

const favorite: FavoriteJob = {
  id: 1,
  title: 'Veri Bilimci',
  company: 'Örnek',
  city: 'Ankara',
  workType: 'Staj',
  postedAt: '2026-12-23',
  salaryRange: { min: 40000, max: 60000 },
  description: 'Açıklama',
  requirements: ['SQL'],
  savedAt: '2026-12-27T10:00:00.000Z',
  status: 'closed',
  lastCheckedAt: '2026-12-27T11:00:00.000Z',
};

beforeEach(() => AsyncStorage.clear());

it('kaydedilen favoriyi bütün alanlarıyla geri okur', async () => {
  await saveFavorites([favorite]);
  await expect(loadFavorites()).resolves.toEqual([favorite]);
});

it('kayıt yoksa veya bozuksa boş liste döner', async () => {
  await expect(loadFavorites()).resolves.toEqual([]);
  await AsyncStorage.setItem(FAVORITES_STORAGE_KEY, '{bozuk');
  await expect(loadFavorites()).resolves.toEqual([]);
});

it('eksik alanlı kayıtları eler, sağlamları korur', async () => {
  await AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([{ id: 2 }, null, favorite]));
  await expect(loadFavorites()).resolves.toEqual([favorite]);
});

it('art arda yazmalarda son liste kalır', async () => {
  await Promise.all([saveFavorites([favorite]), saveFavorites([])]);
  await expect(loadFavorites()).resolves.toEqual([]);
});
