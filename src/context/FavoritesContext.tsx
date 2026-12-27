import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert } from 'react-native';

import { ApiError, fetchJobDetail } from '../api/client';
import { loadFavorites, saveFavorites } from '../storage/favoritesStorage';
import type { FavoriteJob, JobDetail, JobSummary } from '../types/job';

const SYNC_CONCURRENCY = 4;

/** 'unreachable': API'ye ulaşılamadı, kayıtlı bilgilerin güncelliği bilinmiyor. */
export type SyncResult = 'completed' | 'unreachable';

type FavoritableJob = JobSummary & Partial<Pick<JobDetail, 'description' | 'requirements'>>;

interface FavoritesContextValue {
  /** En son eklenen en üstte. */
  favorites: FavoriteJob[];
  isFavorite: (id: number) => boolean;
  toggleFavorite: (job: FavoritableJob) => void;
  markFavoriteClosed: (id: number) => void;
  markFavoriteActive: (id: number, detail: JobDetail) => void;
  syncFavoritesStatus: () => Promise<SyncResult>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function createFavorite(job: FavoritableJob): FavoriteJob {
  return {
    id: job.id,
    title: job.title,
    company: job.company,
    city: job.city,
    workType: job.workType,
    postedAt: job.postedAt,
    salaryRange: job.salaryRange,
    description: job.description,
    requirements: job.requirements,
    savedAt: new Date().toISOString(),
    status: 'active',
    lastCheckedAt: null,
  };
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<FavoriteJob[] | null>(null);
  // Eşzamanlı istek cevapları render beklemeden en güncel listenin üzerine yazabilsin diye.
  const favoritesRef = useRef<FavoriteJob[]>([]);
  const activeSyncRef = useRef<Promise<SyncResult> | null>(null);

  useEffect(() => {
    let isMounted = true;
    void loadFavorites().then((loaded) => {
      if (!isMounted) return;
      favoritesRef.current = loaded;
      setFavorites(loaded);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const commit = useCallback((next: FavoriteJob[]) => {
    favoritesRef.current = next;
    setFavorites(next);
    saveFavorites(next).catch(() => {
      Alert.alert(
        'Favoriler kaydedilemedi',
        'Değişiklik uygulama kapanınca kaybolabilir. Telefonundaki boş alanı kontrol et.',
      );
    });
  }, []);

  const toggleFavorite = useCallback(
    (job: FavoritableJob) => {
      const current = favoritesRef.current;
      const remaining = current.filter((favorite) => favorite.id !== job.id);
      commit(remaining.length < current.length ? remaining : [createFavorite(job), ...current]);
    },
    [commit],
  );

  const updateFavorite = useCallback(
    (id: number, changes: Partial<FavoriteJob>) => {
      // İstek sürerken favoriden çıkarılan ilan geri eklenmez.
      if (!favoritesRef.current.some((favorite) => favorite.id === id)) return;
      commit(
        favoritesRef.current.map((favorite) =>
          favorite.id === id
            ? { ...favorite, ...changes, lastCheckedAt: new Date().toISOString() }
            : favorite,
        ),
      );
    },
    [commit],
  );

  const markFavoriteClosed = useCallback(
    (id: number) => updateFavorite(id, { status: 'closed' }),
    [updateFavorite],
  );

  const markFavoriteActive = useCallback(
    (id: number, detail: JobDetail) => updateFavorite(id, { ...detail, id, status: 'active' }),
    [updateFavorite],
  );

  const syncFavoritesStatus = useCallback(() => {
    const checkAll = async (): Promise<SyncResult> => {
      const pendingIds = favoritesRef.current.map((favorite) => favorite.id);
      let isUnreachable = false;

      const checkNext = async (): Promise<void> => {
        const id = pendingIds.shift();
        if (id === undefined || isUnreachable) return;
        try {
          markFavoriteActive(id, await fetchJobDetail(id));
        } catch (error) {
          // Yalnızca 410 ilanın kapandığını kanıtlar; 500 gibi geçici hatalarda durum korunur.
          if (error instanceof ApiError && error.kind === 'closed') markFavoriteClosed(id);
          if (error instanceof ApiError && error.kind === 'network') isUnreachable = true;
        }
        return checkNext();
      };

      await Promise.all(Array.from({ length: SYNC_CONCURRENCY }, checkNext));
      return isUnreachable ? 'unreachable' : 'completed';
    };

    activeSyncRef.current ??= checkAll().finally(() => {
      activeSyncRef.current = null;
    });
    return activeSyncRef.current;
  }, [markFavoriteActive, markFavoriteClosed]);

  const value = useMemo<FavoritesContextValue | null>(() => {
    if (!favorites) return null;
    const ids = new Set(favorites.map((favorite) => favorite.id));
    return {
      favorites,
      isFavorite: (id) => ids.has(id),
      toggleFavorite,
      markFavoriteClosed,
      markFavoriteActive,
      syncFavoritesStatus,
    };
  }, [favorites, markFavoriteActive, markFavoriteClosed, syncFavoritesStatus, toggleFavorite]);

  // Kayıtlar okunmadan ekran açılırsa erken bir dokunuş diskteki listeyi ezebilir.
  if (!value) return null;
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const value = useContext(FavoritesContext);
  if (!value) throw new Error('useFavorites, FavoritesProvider içinde kullanılmalıdır.');
  return value;
}
