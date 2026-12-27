import { act, renderHook } from '@testing-library/react-native';

import { ApiError, fetchJobs, type FetchJobsParams } from '../../api/client';
import type { JobsResponse } from '../../types/job';
import { SEARCH_DEBOUNCE_MS, useJobs, type UseJobsParams } from '../useJobs';

jest.mock('../../api/client', () => ({
  ...jest.requireActual<typeof import('../../api/client')>('../../api/client'),
  fetchJobs: jest.fn(),
}));

interface PendingRequest {
  params: FetchJobsParams;
  resolve: (response: JobsResponse) => Promise<void>;
  reject: (error: ApiError) => Promise<void>;
}

const fetchJobsMock = jest.mocked(fetchJobs);
let requests: PendingRequest[] = [];

const networkError = new ApiError('network', 'Bağlantı yok');
const serverError = new ApiError('server', 'Sunucu hatası', 500);

function pageOf(ids: number[], overrides: Partial<JobsResponse> = {}): JobsResponse {
  return {
    items: ids.map((id) => ({
      id,
      title: `İlan ${id}`,
      company: 'Örnek',
      city: 'Ankara',
      workType: 'Staj',
      postedAt: '2026-12-23',
      salaryRange: null,
    })),
    page: 1,
    pageSize: 20,
    totalCount: ids.length,
    hasNext: false,
    ...overrides,
  };
}

const defaultParams: UseJobsParams = { search: '', city: null };
const renderJobs = (initialProps = defaultParams) => renderHook(useJobs, { initialProps });
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

beforeEach(() => {
  jest.useFakeTimers();
  requests = [];
  // Sahte istek iptal sinyalini bilerek dinlemez: geç dönen eski cevapların
  // yalnızca sıra numarasıyla da elendiği böylece doğrulanır.
  fetchJobsMock.mockImplementation(
    (params = {}) =>
      new Promise((resolve, reject) => {
        requests.push({
          params,
          resolve: (response) => act(async () => resolve(response)),
          reject: (error) => act(async () => reject(error)),
        });
      }),
  );
});

afterEach(() => {
  jest.useRealTimers();
});

describe('yarış durumu koruması', () => {
  it('geç dönen eski arama, yeni aramanın sonucunu ezmez', async () => {
    const { result, rerender } = await renderJobs();
    await requests[0].resolve(pageOf([1]));

    await rerender({ search: 'a', city: null });
    await wait(SEARCH_DEBOUNCE_MS);
    await rerender({ search: 'analist', city: null });
    await wait(SEARCH_DEBOUNCE_MS);
    expect(requests.map(({ params }) => params.search)).toEqual(['', 'a', 'analist']);
    expect(requests[1].params.signal?.aborted).toBe(true);

    await requests[2].resolve(pageOf([30]));
    await requests[1].resolve(pageOf([10, 11]));
    expect(result.current.items.map((job) => job.id)).toEqual([30]);
    expect(result.current.totalCount).toBe(1);
  });

  it('eski isteğin geç gelen hatası yeni sonucu bozmaz', async () => {
    const { result, rerender } = await renderJobs();
    await rerender({ search: '', city: 'Ankara' });
    await requests[1].resolve(pageOf([5]));
    await requests[0].reject(serverError);
    expect(result.current.items).toHaveLength(1);
    expect(result.current.error).toBeUndefined();
  });

  it('debounce beklenirken dönen eski cevabı da yok sayar', async () => {
    const { result, rerender } = await renderJobs();
    await rerender({ search: 'analist', city: null });
    await requests[0].resolve(pageOf([1]));
    expect(result.current.items).toEqual([]);
    expect(result.current.isLoading).toBe(true);
  });

  it('hızlı yazımda yalnızca son metni, seçili şehirle birlikte arar', async () => {
    const { rerender } = await renderJobs({ search: '', city: 'İzmir' });
    for (const search of ['m', 'mo', 'mobil', 'mobil ']) {
      await rerender({ search, city: 'İzmir' });
      await wait(100);
    }
    await wait(SEARCH_DEBOUNCE_MS);
    expect(requests).toHaveLength(2);
    expect(requests[1].params).toMatchObject({ search: 'mobil', city: 'İzmir', page: 1 });
  });

  it('ekran kapanınca süren isteği iptal eder', async () => {
    const { unmount } = await renderJobs();
    await unmount();
    expect(requests[0].params.signal?.aborted).toBe(true);
  });
});

describe('sayfalama', () => {
  it('sonraki sayfayı bir kez ister, ekler ve son sayfada durur', async () => {
    const { result } = await renderJobs();
    await requests[0].resolve(pageOf([1, 2], { hasNext: true, totalCount: 3 }));

    await act(async () => {
      result.current.loadMore();
      result.current.loadMore();
    });
    expect(requests).toHaveLength(2);
    expect(requests[1].params.page).toBe(2);

    await requests[1].resolve(pageOf([2, 3], { page: 2, totalCount: 3 }));
    expect(result.current.items.map((job) => job.id)).toEqual([1, 2, 3]);

    await act(async () => result.current.loadMore());
    expect(requests).toHaveLength(2);
  });

  it('hata olursa listeyi korur ve aynı sayfayı yalnızca elle yeniden dener', async () => {
    const { result } = await renderJobs();
    await requests[0].resolve(pageOf([1], { hasNext: true }));
    await act(async () => result.current.loadMore());
    await requests[1].reject(serverError);

    expect(result.current.items).toHaveLength(1);
    expect(result.current.loadMoreError).toBe(serverError);

    await act(async () => result.current.loadMore());
    expect(requests).toHaveLength(2);

    await act(async () => result.current.retryLoadMore());
    expect(requests[2].params.page).toBe(2);
    await requests[2].resolve(pageOf([2]));
    expect(result.current.items).toHaveLength(2);
    expect(result.current.loadMoreError).toBeUndefined();
  });
});

describe('ilk yükleme ve yenileme', () => {
  it('ilk yükleme hatasını bildirir ve yeniden denenebilir', async () => {
    const { result } = await renderJobs();
    await requests[0].reject(networkError);
    expect(result.current.error).toBe(networkError);

    await act(async () => result.current.retry());
    expect(result.current.isLoading).toBe(true);
    await requests[1].resolve(pageOf([1]));
    expect(result.current.items).toHaveLength(1);
    expect(result.current.error).toBeUndefined();
  });

  it('yenileme hatasında mevcut listeyi ve sayfalamayı korur', async () => {
    const { result } = await renderJobs();
    await requests[0].resolve(pageOf([1], { hasNext: true }));
    await act(async () => result.current.refresh());
    expect(result.current.isRefreshing).toBe(true);
    expect(result.current.items).toHaveLength(1);

    await requests[1].reject(networkError);
    expect(result.current.items).toHaveLength(1);
    expect(result.current.refreshError).toBe(networkError);

    await act(async () => result.current.dismissRefreshError());
    expect(result.current.refreshError).toBeUndefined();
    await act(async () => result.current.loadMore());
    expect(requests[2].params.page).toBe(2);
  });

  it('yenileme, süren sayfa yüklemesini iptal edip listeyi baştan kurar', async () => {
    const { result } = await renderJobs();
    await requests[0].resolve(pageOf([1], { hasNext: true }));
    await act(async () => result.current.loadMore());
    await act(async () => result.current.refresh());
    await requests[2].resolve(pageOf([9]));
    await requests[1].resolve(pageOf([2]));
    expect(result.current.items.map((job) => job.id)).toEqual([9]);
  });
});
