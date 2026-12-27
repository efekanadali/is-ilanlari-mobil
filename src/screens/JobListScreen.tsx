import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  type ListRenderItemInfo,
  Platform,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';

import { CityFilter } from '../components/CityFilter';
import { InlineNotice } from '../components/InlineNotice';
import { JobCard } from '../components/JobCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchInput } from '../components/SearchInput';
import { StatusMessage } from '../components/StatusMessage';
import { useFavorites } from '../context/FavoritesContext';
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
  const listRef = useRef<FlatList<JobSummary>>(null);
  const [search, setSearch] = useState('');
  const [city, setCity] = useState<string | null>(null);
  const { isFavorite, toggleFavorite } = useFavorites();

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

  const clearFilters = useCallback(() => {
    setSearch('');
    setCity(null);
  }, []);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<JobSummary>) => (
      <JobCard
        job={item}
        isFavorite={isFavorite(item.id)}
        onPress={openJob}
        onToggleFavorite={toggleFavorite}
      />
    ),
    [isFavorite, openJob, toggleFavorite],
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
      <ScreenHeader
        title="İş İlanları"
        count={jobs.totalCount !== null ? `${formatNumber(jobs.totalCount)} ilan` : undefined}
      >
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
      </ScreenHeader>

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
