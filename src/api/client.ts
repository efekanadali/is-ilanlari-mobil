import type { JobDetail, JobsResponse } from '../types/job';
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from './config';

export type ApiErrorKind = 'network' | 'closed' | 'not_found' | 'server' | 'aborted';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

export interface FetchJobsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  city?: string | null;
  signal?: AbortSignal;
}

const MESSAGES = {
  network: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.',
  timeout: 'Sunucu zamanında cevap vermedi. Lütfen tekrar dene.',
  aborted: 'İstek iptal edildi.',
  closed: 'Bu ilan yayından kaldırıldı.',
  notFound: 'İlan bulunamadı.',
  server: 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.',
} as const;

function errorFromStatus(status: number): ApiError {
  if (status === 410) return new ApiError('closed', MESSAGES.closed, status);
  if (status === 404) return new ApiError('not_found', MESSAGES.notFound, status);
  return new ApiError('server', MESSAGES.server, status);
}

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  if (signal?.aborted) throw new ApiError('aborted', MESSAGES.aborted);

  // Çağıranın iptali ile zaman aşımı tek bir sinyalde birleşir; hangisinin
  // gerçekleştiği `signal.aborted` ve `timedOut` ile ayırt edilir.
  const controller = new AbortController();
  let timedOut = false;
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) throw errorFromStatus(response.status);
    return await readJson<T>(response);
  } catch (error) {
    if (signal?.aborted) throw new ApiError('aborted', MESSAGES.aborted);
    if (timedOut) throw new ApiError('network', MESSAGES.timeout);
    if (error instanceof ApiError) throw error;
    throw new ApiError('network', MESSAGES.network);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

async function readJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch (error) {
    // Bozuk JSON sunucu hatasıdır; gövde okunurken kopan bağlantı ise ağ hatası olarak kalır.
    if (error instanceof SyntaxError) {
      throw new ApiError('server', MESSAGES.server, response.status);
    }
    throw error;
  }
}

export function fetchJobs({
  page = 1,
  pageSize = 20,
  search,
  city,
  signal,
}: FetchJobsParams = {}): Promise<JobsResponse> {
  const query = [`page=${page}`, `pageSize=${pageSize}`];
  const trimmedSearch = search?.trim();
  if (trimmedSearch) query.push(`search=${encodeURIComponent(trimmedSearch)}`);
  if (city) query.push(`city=${encodeURIComponent(city)}`);
  return request<JobsResponse>(`/api/jobs?${query.join('&')}`, signal);
}

export function fetchJobDetail(id: number, signal?: AbortSignal): Promise<JobDetail> {
  return request<JobDetail>(`/api/jobs/${id}`, signal);
}

export function fetchCities(signal?: AbortSignal): Promise<string[]> {
  return request<string[]>('/api/cities', signal);
}
