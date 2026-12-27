import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';

import { ApiError, fetchJobDetail } from '../../api/client';
import { loadFavorites } from '../../storage/favoritesStorage';
import type { JobDetail, JobSummary } from '../../types/job';
import { FavoritesProvider, useFavorites } from '../FavoritesContext';

jest.mock('../../api/client', () => ({
  ...jest.requireActual<typeof import('../../api/client')>('../../api/client'),
  fetchJobDetail: jest.fn(),
}));

const fetchDetailMock = jest.mocked(fetchJobDetail);

const summaryOf = (id: number): JobSummary => ({
  id,
  title: `İlan ${id}`,
  company: 'Örnek',
  city: 'Ankara',
  workType: 'Staj',
  postedAt: '2026-12-23',
  salaryRange: null,
});
const detailOf = (id: number): JobDetail => ({
  ...summaryOf(id),
  title: `Güncel ilan ${id}`,
  description: 'Açıklama',
  requirements: ['SQL'],
});

const openApp = () => renderHook(useFavorites, { wrapper: FavoritesProvider });

beforeEach(async () => {
  fetchDetailMock.mockReset();
  await AsyncStorage.clear();
});

it('favori uygulama yeniden açıldığında korunur ve çıkarılabilir', async () => {
  const first = await openApp();
  await act(async () => first.result.current.toggleFavorite(summaryOf(1)));
  await act(async () => first.result.current.toggleFavorite(detailOf(2)));
  await first.unmount();

  const second = await openApp();
  expect(second.result.current.favorites.map((job) => job.id)).toEqual([2, 1]);
  expect(second.result.current.favorites[0]).toMatchObject({
    description: 'Açıklama',
    requirements: ['SQL'],
    status: 'active',
  });

  await act(async () => second.result.current.toggleFavorite(summaryOf(2)));
  expect(second.result.current.isFavorite(2)).toBe(false);
  expect((await loadFavorites()).map((job) => job.id)).toEqual([1]);
});

it('listeden eklenen favoriyi detay bilgisiyle zenginleştirip saklar', async () => {
  const { result } = await openApp();
  await act(async () => result.current.toggleFavorite(summaryOf(1)));
  await act(async () => result.current.markFavoriteActive(1, detailOf(1)));
  expect((await loadFavorites())[0]).toMatchObject({
    title: 'Güncel ilan 1',
    description: 'Açıklama',
    lastCheckedAt: expect.any(String),
  });
});

it('favori olmayan ilanı işaretleme isteği listeye ilan eklemez', async () => {
  const { result } = await openApp();
  await act(async () => result.current.markFavoriteActive(1, detailOf(1)));
  await act(async () => result.current.markFavoriteClosed(1));
  expect(result.current.favorites).toEqual([]);
});

it('eşitlemede yalnızca 410 dönen ilanı kapalı işaretler', async () => {
  const { result } = await openApp();
  for (const id of [1, 2, 3, 4]) {
    await act(async () => result.current.toggleFavorite(summaryOf(id)));
  }
  await act(async () => result.current.markFavoriteClosed(4));
  fetchDetailMock.mockImplementation(async (id) => {
    if (id === 1) return detailOf(1);
    if (id === 2) throw new ApiError('closed', 'Kaldırıldı', 410);
    throw new ApiError('server', 'Hata', 500);
  });

  await act(async () => {
    await expect(result.current.syncFavoritesStatus()).resolves.toBe('completed');
  });

  const byId = new Map((await loadFavorites()).map((job) => [job.id, job]));
  expect(byId.get(1)).toMatchObject({ status: 'active', title: 'Güncel ilan 1' });
  expect(byId.get(2)).toMatchObject({ status: 'closed', title: 'İlan 2' });
  expect(byId.get(3)).toMatchObject({ status: 'active', lastCheckedAt: null });
  expect(byId.get(4)?.status).toBe('closed');
});

it('ağ hatasında durumları korur ve ulaşılamadığını bildirir', async () => {
  const { result } = await openApp();
  await act(async () => result.current.toggleFavorite(summaryOf(1)));
  fetchDetailMock.mockRejectedValue(new ApiError('network', 'Bağlantı yok'));
  await act(async () => {
    await expect(result.current.syncFavoritesStatus()).resolves.toBe('unreachable');
  });
  expect(result.current.favorites[0]).toMatchObject({ status: 'active', lastCheckedAt: null });
});

it('eşitleme sürerken çıkarılan favoriyi geri getirmez', async () => {
  const { result } = await openApp();
  await act(async () => result.current.toggleFavorite(summaryOf(1)));
  let respond: (detail: JobDetail) => void = () => undefined;
  fetchDetailMock.mockReturnValue(new Promise((resolve) => (respond = resolve)));

  await act(async () => {
    const sync = result.current.syncFavoritesStatus();
    result.current.toggleFavorite(summaryOf(1));
    respond(detailOf(1));
    await sync;
  });
  expect(result.current.favorites).toEqual([]);
});
