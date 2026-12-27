import { fireEvent, render, screen } from '@testing-library/react-native';
import mockSafeAreaContext from 'react-native-safe-area-context/jest/mock';

import App from '../../../App';
import { ApiError, fetchCities, fetchJobs } from '../../api/client';
import type { JobSummary } from '../../types/job';

jest.mock('react-native-safe-area-context', () => mockSafeAreaContext);
jest.mock('../../api/client', () => ({
  ...jest.requireActual<typeof import('../../api/client')>('../../api/client'),
  fetchCities: jest.fn(),
  fetchJobs: jest.fn(),
}));

const fetchJobsMock = jest.mocked(fetchJobs);
const fetchCitiesMock = jest.mocked(fetchCities);

const job: JobSummary = {
  id: 7,
  title: 'Veri Bilimci',
  company: 'Örnek Medya',
  city: 'Ankara',
  workType: 'Tam zamanlı',
  postedAt: '2026-12-23',
  salaryRange: { min: 40000, max: 60000 },
};

function respondWith(items: JobSummary[], totalCount = items.length) {
  fetchJobsMock.mockResolvedValue({ items, page: 1, pageSize: 20, totalCount, hasNext: false });
}

beforeEach(() => {
  fetchJobsMock.mockReset();
  fetchCitiesMock.mockReset();
  fetchCitiesMock.mockResolvedValue(['Ankara', 'İzmir']);
});

it('ilanları gösterir, maaşı olmayan kartta rozeti gizler ve detaya geçer', async () => {
  respondWith([job, { ...job, id: 8, title: 'Stajyer', salaryRange: null }], 500);
  await render(<App />);

  expect(await screen.findByText('500 ilan')).toBeTruthy();
  expect(screen.getAllByText('40.000 - 60.000 TL')).toHaveLength(1);

  await fireEvent.press(screen.getByText('Veri Bilimci'));
  expect(await screen.findByText('İlanın ayrıntıları burada yer alacak.')).toBeTruthy();
});

it('kalp düğmesi detaya geçmeden favori durumunu değiştirir', async () => {
  respondWith([job]);
  await render(<App />);
  await fireEvent.press(await screen.findByLabelText('Veri Bilimci: favorilere ekle'));
  expect(screen.getByLabelText('Veri Bilimci: favorilerden çıkar')).toBeTruthy();
  expect(screen.queryByText('İlanın ayrıntıları burada yer alacak.')).toBeNull();
});

it.each([
  ['network', 'Bağlantı kurulamadı'],
  ['server', 'Sunucu hatası'],
] as const)('%s hatasında "%s" gösterir ve yeniden dener', async (kind, title) => {
  fetchJobsMock.mockRejectedValueOnce(new ApiError(kind, 'Açıklama'));
  await render(<App />);
  expect(await screen.findByText(title)).toBeTruthy();

  respondWith([job]);
  await fireEvent.press(screen.getByText('Tekrar dene'));
  expect(await screen.findByText('Veri Bilimci')).toBeTruthy();
});

it('sonuç yoksa filtreleri temizleme seçeneği sunar', async () => {
  respondWith([]);
  await render(<App />);
  await fireEvent.press(await screen.findByRole('button', { name: 'İzmir' }));
  expect(await screen.findByText('Sonuç bulunamadı')).toBeTruthy();
  expect(fetchJobsMock).toHaveBeenLastCalledWith(expect.objectContaining({ city: 'İzmir' }));

  await fireEvent.press(screen.getByText('Filtreleri temizle'));
  expect(await screen.findByText('Henüz ilan yok')).toBeTruthy();
  expect(fetchJobsMock).toHaveBeenLastCalledWith(expect.objectContaining({ city: null }));
});

it('şehirler yüklenemese de ilanları gösterir', async () => {
  fetchCitiesMock.mockRejectedValue(new ApiError('server', 'Hata', 500));
  respondWith([job]);
  await render(<App />);
  expect(await screen.findByText('Veri Bilimci')).toBeTruthy();
  expect(screen.getByText('Şehirler yüklenemedi, tekrar dene')).toBeTruthy();
});
