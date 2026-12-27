import { useCallback, useEffect, useReducer, useRef } from 'react';

import { ApiError, fetchJobs } from '../api/client';
import type { JobsResponse, JobSummary } from '../types/job';

export const JOBS_PAGE_SIZE = 20;
export const SEARCH_DEBOUNCE_MS = 300;

/** Aynı anda en fazla bir istek sürer; tür, hatanın nerede gösterileceğini belirler. */
type RequestKind = 'initial' | 'refresh' | 'more';

interface JobsState {
  items: JobSummary[];
  totalCount: number | null;
  activeRequest: RequestKind | null;
  errors: Partial<Record<RequestKind, ApiError>>;
}

type JobsAction =
  | { type: 'started'; kind: RequestKind }
  | { type: 'succeeded'; kind: RequestKind; response: JobsResponse }
  | { type: 'failed'; kind: RequestKind; error: ApiError }
  | { type: 'refreshErrorDismissed' };

const initialState: JobsState = {
  items: [],
  totalCount: null,
  activeRequest: 'initial',
  errors: {},
};

/** Sayfalar arasında ilan kayarsa aynı ilan iki kez gelebilir; anahtarlar tekil kalmalıdır. */
function appendUnique(current: JobSummary[], incoming: JobSummary[]): JobSummary[] {
  const knownIds = new Set(current.map((job) => job.id));
  return [...current, ...incoming.filter((job) => !knownIds.has(job.id))];
}

function jobsReducer(state: JobsState, action: JobsAction): JobsState {
  switch (action.type) {
    case 'started':
      // Yeni sorguda eski sonuçlar kaldırılır; yenileme ve sayfalamada liste korunur.
      return action.kind === 'initial'
        ? initialState
        : { ...state, activeRequest: action.kind, errors: {} };
    case 'succeeded':
      return {
        items:
          action.kind === 'more'
            ? appendUnique(state.items, action.response.items)
            : action.response.items,
        totalCount: action.response.totalCount,
        activeRequest: null,
        errors: {},
      };
    case 'failed':
      return { ...state, activeRequest: null, errors: { [action.kind]: action.error } };
    case 'refreshErrorDismissed':
      return { ...state, errors: { ...state.errors, refresh: undefined } };
  }
}

export interface UseJobsParams {
  search: string;
  city: string | null;
}

export interface UseJobsResult {
  items: JobSummary[];
  /** İlk cevap gelene kadar null. */
  totalCount: number | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  error?: ApiError;
  refreshError?: ApiError;
  loadMoreError?: ApiError;
  retry: () => void;
  refresh: () => void;
  loadMore: () => void;
  retryLoadMore: () => void;
  dismissRefreshError: () => void;
}

export function useJobs({ search, city }: UseJobsParams): UseJobsResult {
  const [state, dispatch] = useReducer(jobsReducer, initialState);
  const query = search.trim();

  const requestIdRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  // onEndReached art arda tetiklenebildiği için korumalar render beklemeden güncellenir.
  const activeRequestRef = useRef<RequestKind | null>(null);
  const nextPageRef = useRef<number | null>(null);
  const previousQueryRef = useRef(query);

  /** Süren isteği iptal eder ve cevabı yine de gelirse yok sayılmasını sağlar. */
  const cancelActiveRequest = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    activeRequestRef.current = null;
    requestIdRef.current += 1;
  }, []);

  const load = useCallback(
    async (kind: RequestKind, page: number) => {
      cancelActiveRequest();
      const requestId = requestIdRef.current;
      const controller = new AbortController();
      controllerRef.current = controller;
      activeRequestRef.current = kind;
      dispatch({ type: 'started', kind });

      try {
        const response = await fetchJobs({
          page,
          pageSize: JOBS_PAGE_SIZE,
          search: query,
          city,
          signal: controller.signal,
        });
        if (requestId !== requestIdRef.current) return;
        activeRequestRef.current = null;
        nextPageRef.current = response.hasNext ? page + 1 : null;
        dispatch({ type: 'succeeded', kind, response });
      } catch (error) {
        if (requestId !== requestIdRef.current) return;
        activeRequestRef.current = null;
        dispatch({
          type: 'failed',
          kind,
          error:
            error instanceof ApiError
              ? error
              : new ApiError('server', 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.'),
        });
      }
    },
    [cancelActiveRequest, city, query],
  );

  useEffect(() => {
    const isTyping = query !== '' && query !== previousQueryRef.current;
    previousQueryRef.current = query;
    nextPageRef.current = null;

    if (!isTyping) {
      void load('initial', 1);
      return cancelActiveRequest;
    }

    // Eski istek bekleme süresinde de sonuç yazamasın diye iptal debounce'tan önce yapılır.
    activeRequestRef.current = 'initial';
    dispatch({ type: 'started', kind: 'initial' });
    const timer = setTimeout(() => void load('initial', 1), SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      cancelActiveRequest();
    };
  }, [cancelActiveRequest, load, query]);

  const retry = useCallback(() => void load('initial', 1), [load]);

  const hasInitialError = state.errors.initial !== undefined;
  const refresh = useCallback(() => {
    if (activeRequestRef.current === 'initial' || activeRequestRef.current === 'refresh') return;
    void load(hasInitialError ? 'initial' : 'refresh', 1);
  }, [hasInitialError, load]);

  const retryLoadMore = useCallback(() => {
    if (activeRequestRef.current !== null || nextPageRef.current === null) return;
    void load('more', nextPageRef.current);
  }, [load]);

  // Hata sonrası kaydırma kendiliğinden yeni istek üretmez; kullanıcı "Tekrar dene"ye basar.
  const hasLoadMoreError = state.errors.more !== undefined;
  const loadMore = useCallback(() => {
    if (!hasLoadMoreError) retryLoadMore();
  }, [hasLoadMoreError, retryLoadMore]);

  const dismissRefreshError = useCallback(() => dispatch({ type: 'refreshErrorDismissed' }), []);

  return {
    items: state.items,
    totalCount: state.totalCount,
    isLoading: state.activeRequest === 'initial',
    isRefreshing: state.activeRequest === 'refresh',
    isLoadingMore: state.activeRequest === 'more',
    error: state.errors.initial,
    refreshError: state.errors.refresh,
    loadMoreError: state.errors.more,
    retry,
    refresh,
    loadMore,
    retryLoadMore,
    dismissRefreshError,
  };
}
