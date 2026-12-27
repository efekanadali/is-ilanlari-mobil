import { useCallback, useEffect, useState } from 'react';

import { ApiError, fetchJobDetail } from '../api/client';
import type { JobDetail } from '../types/job';

interface JobDetailState {
  detail?: JobDetail;
  error?: ApiError;
}

export interface UseJobDetailResult extends JobDetailState {
  isLoading: boolean;
  retry: () => void;
}

export function useJobDetail(jobId: number): UseJobDetailResult {
  const [state, setState] = useState<JobDetailState>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchJobDetail(jobId, controller.signal)
      .then((detail) => {
        if (!controller.signal.aborted) setState({ detail });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          error:
            error instanceof ApiError
              ? error
              : new ApiError('server', 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.'),
        });
      });
    return () => controller.abort();
  }, [jobId, attempt]);

  const retry = useCallback(() => {
    setState({});
    setAttempt((current) => current + 1);
  }, []);

  return { ...state, isLoading: !state.detail && !state.error, retry };
}
