import { useCallback, useEffect, useState } from 'react';

import { fetchCities } from '../api/client';

export interface UseCitiesResult {
  cities: string[];
  hasError: boolean;
  retry: () => void;
}

export function useCities(): UseCitiesResult {
  const [cities, setCities] = useState<string[]>([]);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchCities(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setCities(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setHasError(true);
      });
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setHasError(false);
    setAttempt((current) => current + 1);
  }, []);

  return { cities, hasError, retry };
}
