import AsyncStorage from '@react-native-async-storage/async-storage';
import { type NetInfoState, useNetInfo } from '@react-native-community/netinfo';
import { fireEvent, render, screen } from '@testing-library/react-native';

import App from '../../../App';
import { ApiError, fetchCities, fetchJobDetail, fetchJobs } from '../../api/client';
import { loadFavorites, saveFavorites } from '../../storage/favoritesStorage';
import type { FavoriteJob, JobDetail } from '../../types/job';

jest.mock('../../api/client', () => ({
  ...jest.requireActual<typeof import('../../api/client')>('../../api/client'),
  fetchCities: jest.fn(),
  fetchJobs: jest.fn(),
  fetchJobDetail: jest.fn(),
}));

const fetchJobsMock = jest.mocked(fetchJobs);
const fetchDetailMock = jest.mocked(fetchJobDetail);

const detail: JobDetail = {
  id: 7,
  title: 'Veri Bilimci',
  company: 'Örnek Medya',
  city: 'Ankara',
  workType: 'Tam zamanlı',
  postedAt: '2026-12-23',
  salaryRange: { min: 40000, max: 60000 },
  description: 'Veri ekibine katıl.',
  requirements: ['SQL bilgisi'],
};
const favorite: FavoriteJob = {
  ...detail,
  savedAt: '2026-12-27T10:00:00.000Z',
  status: 'active',
  lastCheckedAt: null,
};

const LIST_BANNER = /^Çevrimdışı mod — Kaydedilen favoriler gösteriliyor/;
const DETAIL_BANNER = /^Çevrimdışı mod — Kaydedilmiş bilgiler gösteriliyor/;
const CLOSED_TITLE = 'Bu ilan yayından kaldırıldı';
const networkError = new ApiError('network', 'Sunucuya ulaşılamadı.');
const closedError = new ApiError('closed', 'Kaldırıldı', 410);

function setConnection(isConnected: boolean | null) {
  jest
    .mocked(useNetInfo)
    .mockReturnValue({ isConnected, isInternetReachable: isConnected } as NetInfoState);
}

async function openFavorites() {
  await render(<App />);
  await fireEvent.press(await screen.findByRole('button', { name: /Favoriler/ }));
}

async function openDetailFromList() {
  const { description: _description, requirements: _requirements, ...summary } = detail;
  fetchJobsMock.mockResolvedValue({
    items: [summary],
    page: 1,
    pageSize: 20,
    totalCount: 1,
    hasNext: false,
  });
  await render(<App />);
  await fireEvent.press(await screen.findByText('Veri Bilimci'));
}

beforeEach(async () => {
  await AsyncStorage.clear();
  setConnection(true);
  jest.mocked(fetchCities).mockReset().mockResolvedValue([]);
  fetchJobsMock.mockReset().mockRejectedValue(networkError);
  fetchDetailMock.mockReset();
});

describe('Zeynep senaryosu', () => {
  it('internet yokken favoriyi ve kayıtlı detayını uyarıyla gösterir', async () => {
    await saveFavorites([favorite]);
    setConnection(false);
    fetchDetailMock.mockRejectedValue(networkError);
    await openFavorites();

    expect(await screen.findByText(LIST_BANNER)).toBeTruthy();
    expect(screen.getByText('1 kayıtlı ilan')).toBeTruthy();
    expect(screen.queryByText('Yayından Kaldırıldı')).toBeNull();
    expect(fetchDetailMock).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText('Veri Bilimci'));
    expect(await screen.findByText(DETAIL_BANNER)).toBeTruthy();
    expect(screen.getByText('Veri ekibine katıl.')).toBeTruthy();
    expect(screen.getByText('SQL bilgisi')).toBeTruthy();
  });

  it('internet varken ilanı silmeden "Yayından Kaldırıldı" olarak işaretler', async () => {
    await saveFavorites([favorite]);
    fetchDetailMock.mockRejectedValue(closedError);
    await openFavorites();

    expect(await screen.findByText('Yayından Kaldırıldı')).toBeTruthy();
    expect(screen.getByText('Veri Bilimci')).toBeTruthy();
    expect(screen.queryByText(LIST_BANNER)).toBeNull();
    expect((await loadFavorites())[0].status).toBe('closed');

    await fireEvent.press(screen.getByLabelText('Veri Bilimci: favorilerden çıkar'));
    expect(await screen.findByText('Henüz favori ilanınız yok')).toBeTruthy();
  });
});

it('bağlantı durumu henüz bilinmiyorken çevrimdışı uyarısı göstermez', async () => {
  await saveFavorites([favorite]);
  setConnection(null);
  fetchDetailMock.mockResolvedValue(detail);
  await openFavorites();
  expect(await screen.findByText('1 kayıtlı ilan')).toBeTruthy();
  expect(screen.queryByText(LIST_BANNER)).toBeNull();
});

it('boş favorilerden ilanlara dönülür', async () => {
  await openFavorites();
  await fireEvent.press(await screen.findByText('İlanlara göz at'));
  expect(await screen.findByText('İş İlanları')).toBeTruthy();
});

describe('ilan detayı', () => {
  it('özeti hemen, açıklamayı cevap gelince gösterir', async () => {
    let respond: (value: JobDetail) => void = () => undefined;
    fetchDetailMock.mockReturnValue(new Promise((resolve) => (respond = resolve)));
    await openDetailFromList();
    expect(await screen.findByLabelText('İlan ayrıntıları yükleniyor')).toBeTruthy();
    expect(screen.getByText('Maaş Aralığı')).toBeTruthy();

    respond({ ...detail, requirements: [] });
    expect(await screen.findByText('Veri ekibine katıl.')).toBeTruthy();
    expect(screen.queryByText('Aranan Nitelikler')).toBeNull();
  });

  it('yayından kaldırılan ilanı bildirir ve favoriye ekletmez', async () => {
    fetchDetailMock.mockRejectedValue(closedError);
    await openDetailFromList();
    expect(await screen.findByText(CLOSED_TITLE)).toBeTruthy();
    expect(screen.queryByText('Favorilerden çıkar')).toBeNull();
    expect(screen.queryByLabelText('Veri Bilimci: favorilere ekle')).toBeNull();
  });

  it('favorideki kapalı ilan detaydan çıkarılabilir', async () => {
    await saveFavorites([favorite]);
    fetchDetailMock.mockRejectedValue(closedError);
    await openDetailFromList();
    await fireEvent.press(await screen.findByText('Favorilerden çıkar'));
    expect(screen.getByText(CLOSED_TITLE)).toBeTruthy();
    await expect(loadFavorites()).resolves.toEqual([]);
  });

  it.each([
    [networkError, 'Bağlantı kurulamadı'],
    [new ApiError('server', 'Beklenmeyen hata', 500), 'Sunucu hatası'],
  ])('favoride olmayan ilanda hata gösterir ve yeniden dener', async (error, title) => {
    fetchDetailMock.mockRejectedValueOnce(error).mockResolvedValue(detail);
    await openDetailFromList();
    expect(await screen.findByText(title)).toBeTruthy();
    expect(screen.queryByText(DETAIL_BANNER)).toBeNull();
    await fireEvent.press(screen.getByText('Tekrar dene'));
    expect(await screen.findByText('Veri ekibine katıl.')).toBeTruthy();
  });
});
