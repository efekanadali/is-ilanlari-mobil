import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  FlatList,
  type ListRenderItemInfo,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';

import { InlineNotice } from '../components/InlineNotice';
import { JobCard } from '../components/JobCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusMessage } from '../components/StatusMessage';
import { type SyncResult, useFavorites } from '../context/FavoritesContext';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import type { FavoritesScreenProps } from '../navigation/types';
import { colors } from '../theme/colors';
import type { FavoriteJob, JobSummary } from '../types/job';

const keyExtractor = (job: FavoriteJob) => String(job.id);

export function FavoritesScreen({ navigation }: FavoritesScreenProps) {
  const { favorites, toggleFavorite, syncFavoritesStatus } = useFavorites();
  const { isOffline } = useNetworkStatus();
  const [lastSync, setLastSync] = useState<SyncResult | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Ekran açıkken bağlantı geri gelirse isOffline değişir ve kontrol yeniden çalışır.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      setLastSync(null);
      if (!isOffline) {
        void syncFavoritesStatus().then((result) => {
          if (isActive) setLastSync(result);
        });
      }
      return () => {
        isActive = false;
      };
    }, [isOffline, syncFavoritesStatus]),
  );

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    setLastSync(await syncFavoritesStatus());
    setIsRefreshing(false);
  }, [syncFavoritesStatus]);

  const openJob = useCallback(
    (job: JobSummary) => navigation.navigate('JobDetail', { jobId: job.id, initialSummary: job }),
    [navigation],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<FavoriteJob>) => (
      <JobCard
        job={item}
        isFavorite
        isClosed={item.status === 'closed'}
        onPress={openJob}
        onToggleFavorite={toggleFavorite}
      />
    ),
    [openJob, toggleFavorite],
  );

  const isUnverified = lastSync === 'unreachable' || (isOffline && lastSync !== 'completed');

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Favoriler"
        count={favorites.length > 0 ? `${favorites.length} kayıtlı ilan` : undefined}
      />
      {isUnverified && favorites.length > 0 ? (
        <View style={styles.banner}>
          <InlineNotice
            icon="cloud-offline-outline"
            message="Çevrimdışı mod — Kaydedilen favoriler gösteriliyor, güncellik doğrulanamıyor."
          />
        </View>
      ) : null}
      <FlatList
        data={favorites}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={
          <StatusMessage
            icon="heart-outline"
            title="Henüz favori ilanınız yok"
            description="Kalp simgesine dokunduğunuz ilanlar burada saklanır ve bağlantı yokken de görünür."
            action={{ label: 'İlanlara göz at', onPress: () => navigation.navigate('JobsTab') }}
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  banner: {
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  listContent: {
    flexGrow: 1,
    padding: 16,
  },
  separator: {
    height: 12,
  },
});
