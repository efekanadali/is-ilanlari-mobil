import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  type ListRenderItemInfo,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CityFilter } from '../components/CityFilter';
import { InlineNotice } from '../components/InlineNotice';
import { JobCard } from '../components/JobCard';
import { SearchInput } from '../components/SearchInput';
import { StatusMessage } from '../components/StatusMessage';
import { useCities } from '../hooks/useCities';
import { useJobs } from '../hooks/useJobs';
import type { JobsStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import type { JobSummary } from '../types/job';
import { getErrorTitle } from '../utils/errorMessages';
import { formatNumber } from '../utils/formatters';

type JobListScreenProps = NativeStackScreenProps<JobsStackParamList, 'JobList'>;

const keyExtractor = (job: JobSummary) => String(job.id);

export function JobListScreen({ navigation }: JobListScreenProps) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<JobSummary>>(null);
  const [search, setSearch] = useState('');
  const [city, setCity] = useState<string | null>(null);
  // Faz 3'te kalıcı favori context'i ile değişecek; şimdilik yalnızca bellekte tutulur.
  const [favoriteIds, setFavoriteIds] = useState<ReadonlySet<number>>(new Set());

  const { cities, hasError: hasCitiesError, retry: retryCities } = useCities();
  const jobs = useJobs({ search, city });
  const hasFilters = search.trim() !== '' || city !== null;

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [search, city]);

  const openJob = useCallback(
    (job: JobSummary) => navigation.navigate('JobDetail', { jobId: job.id, initialSummary: job }),
    [navigation],
  );

  const toggleFavorite = useCallback((job: JobSummary) => {
    setFavoriteIds((current) => {
      const next = new Set(current);
      if (!next.delete(job.id)) next.add(job.id);
      return next;
    });
  }, []);

  const clearFilters = useCallback(() => {
    setSearch('');
    setCity(null);
  }, []);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<JobSummary>) => (
      <JobCard
        job={item}
        isFavorite={favoriteIds.has(item.id)}
        onPress={openJob}
        onToggleFavorite={toggleFavorite}
      />
    ),
    [favoriteIds, openJob, toggleFavorite],
  );

  const renderEmpty = () => {
    if (jobs.isLoading) {
      return (
        <View style={styles.loading}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
            accessibilityLabel="İlanlar yükleniyor"
          />
        </View>
      );
    }
    if (jobs.error) {
      return (
        <StatusMessage
          icon={jobs.error.kind === 'network' ? 'cloud-offline-outline' : 'alert-circle-outline'}
          title={getErrorTitle(jobs.error)}
          description={jobs.error.message}
          action={{ label: 'Tekrar dene', onPress: jobs.retry }}
        />
      );
    }
    return hasFilters ? (
      <StatusMessage
        icon="search-outline"
        title="Sonuç bulunamadı"
        description="Aramanı değiştirmeyi veya filtreleri temizlemeyi dene."
        action={{ label: 'Filtreleri temizle', onPress: clearFilters }}
      />
    ) : (
      <StatusMessage
        icon="briefcase-outline"
        title="Henüz ilan yok"
        description="Yeni ilanlar yayınlandığında burada görünecek."
      />
    );
  };

  const renderFooter = () => {
    if (jobs.isLoadingMore) {
      return (
        <ActivityIndicator
          style={styles.footer}
          color={colors.primary}
          accessibilityLabel="Daha fazla ilan yükleniyor"
        />
      );
    }
    if (jobs.loadMoreError) {
      return (
        <View style={styles.footer}>
          <InlineNotice
            message={`${getErrorTitle(jobs.loadMoreError)}. Diğer ilanlar yüklenemedi.`}
            action={{ label: 'Tekrar dene', onPress: jobs.retryLoadMore }}
          />
        </View>
      );
    }
    return undefined;
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.titleRow}>
          <Text style={styles.title} accessibilityRole="header">
            İş İlanları
          </Text>
          {jobs.totalCount !== null ? (
            <Text style={styles.count}>{formatNumber(jobs.totalCount)} ilan</Text>
          ) : null}
        </View>
        <View style={styles.search}>
          <SearchInput value={search} onChangeText={setSearch} />
        </View>
        <CityFilter
          cities={cities}
          selectedCity={city}
          onSelect={setCity}
          hasError={hasCitiesError}
          onRetry={retryCities}
        />
      </View>

      {jobs.refreshError ? (
        <View style={styles.banner}>
          <InlineNotice
            message={`${getErrorTitle(jobs.refreshError)}. Liste yenilenemedi.`}
            action={{ label: 'Kapat', onPress: jobs.dismissRefreshError }}
          />
        </View>
      ) : null}

      <FlatList
        ref={listRef}
        data={jobs.items}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={renderEmpty()}
        ListFooterComponent={renderFooter()}
        refreshControl={
          <RefreshControl
            refreshing={jobs.isRefreshing}
            onRefresh={jobs.refresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        onEndReached={jobs.loadMore}
        onEndReachedThreshold={0.6}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        initialNumToRender={8}
        maxToRenderPerBatch={10}
        windowSize={9}
        // iOS'ta bazı durumlarda boş hücre bıraktığı için yalnızca Android'de açılır.
        removeClippedSubviews={Platform.OS === 'android'}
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
  header: {
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  count: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  search: {
    paddingHorizontal: 16,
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
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingTop: 16,
  },
});
