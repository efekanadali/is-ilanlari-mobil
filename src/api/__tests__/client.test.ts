import { fetchCities, fetchJobDetail, fetchJobs } from '../client';
import { REQUEST_TIMEOUT_MS } from '../config';

const originalFetch = globalThis.fetch;
const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();

function respondWith(status: number, body: unknown) {
  fetchMock.mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response);
}

/** Gerçek fetch gibi, yalnızca sinyal iptal edilince reddeder. */
function hangUntilAborted() {
  fetchMock.mockImplementation(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
        });
      }),
  );
}

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
  jest.useRealTimers();
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

describe('istek adresleri', () => {
  it('arama ve şehir filtrelerini kodlayarak gönderir', async () => {
    respondWith(200, { items: [], page: 2, pageSize: 10, totalCount: 0, hasNext: false });
    await fetchJobs({ page: 2, pageSize: 10, search: ' işçi & usta ', city: 'İstanbul' });

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe('/api/jobs');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      page: '2',
      pageSize: '10',
      search: 'işçi & usta',
      city: 'İstanbul',
    });
  });

  it('boş filtreleri göndermez', async () => {
    respondWith(200, { items: [], page: 1, pageSize: 20, totalCount: 0, hasNext: false });
    await fetchJobs({ search: '  ', city: null });
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/jobs\?page=1&pageSize=20$/);
  });

  it('şehir listesini döner', async () => {
    respondWith(200, ['Ankara', 'İstanbul']);
    await expect(fetchCities()).resolves.toEqual(['Ankara', 'İstanbul']);
  });
});

describe('hata ayrımı', () => {
  it.each([
    [410, 'closed'],
    [404, 'not_found'],
    [500, 'server'],
    [400, 'server'],
  ])('%d cevabını "%s" hatasına çevirir', async (status, kind) => {
    respondWith(status, {});
    await expect(fetchJobDetail(1)).rejects.toMatchObject({ name: 'ApiError', kind, status });
  });

  it('bozuk JSON cevabını sunucu hatası sayar', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => {
        throw new SyntaxError('Unexpected token');
      },
    } as unknown as Response);
    await expect(fetchCities()).rejects.toMatchObject({ kind: 'server', status: 200 });
  });

  it('bağlantı kurulamazsa ağ hatası verir', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(fetchCities()).rejects.toMatchObject({ kind: 'network' });
  });

  it('çağıran iptal ederse "aborted" hatası verir', async () => {
    hangUntilAborted();
    const controller = new AbortController();
    const promise = fetchJobs({ signal: controller.signal });
    controller.abort();
    await expect(promise).rejects.toMatchObject({ kind: 'aborted' });
  });

  it('önceden iptal edilmiş sinyalle istek göndermez', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(fetchCities(controller.signal)).rejects.toMatchObject({ kind: 'aborted' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('zaman aşımını iptalden ayırıp ağ hatası sayar', async () => {
    jest.useFakeTimers();
    hangUntilAborted();
    const expectation = expect(fetchCities()).rejects.toMatchObject({
      kind: 'network',
      message: 'Sunucu zamanında cevap vermedi. Lütfen tekrar dene.',
    });
    jest.advanceTimersByTime(REQUEST_TIMEOUT_MS);
    await expectation;
  });
});
