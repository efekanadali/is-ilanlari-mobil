import Ionicons from '@expo/vector-icons/Ionicons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClosedNotice } from '../components/ClosedNotice';
import { FavoriteButton } from '../components/FavoriteButton';
import { InlineNotice } from '../components/InlineNotice';
import { JobOverview } from '../components/JobOverview';
import { SectionCard } from '../components/SectionCard';
import { StatusMessage } from '../components/StatusMessage';
import { useFavorites } from '../context/FavoritesContext';
import { useJobDetail } from '../hooks/useJobDetail';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import type { JobsStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { getErrorTitle } from '../utils/errorMessages';

/** Ekran iki yığında da aynı parametrelerle yer aldığı için tek yığının tipi yeterlidir. */
type JobDetailScreenProps = NativeStackScreenProps<JobsStackParamList, 'JobDetail'>;

export function JobDetailScreen({ navigation, route }: JobDetailScreenProps) {
  const { jobId, initialSummary } = route.params;
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();
  const { favorites, isFavorite, toggleFavorite, markFavoriteActive, markFavoriteClosed } =
    useFavorites();
  const { detail, error, isLoading, retry } = useJobDetail(jobId);
  // Açılıştaki kopya tutulur; ilan bu ekranda favoriden çıkarılsa da içerik kaybolmaz.
  const [snapshot] = useState(() => favorites.find((favorite) => favorite.id === jobId));

  const isSaved = isFavorite(jobId);
  const job = detail ?? snapshot ?? initialSummary;
  const description = detail?.description ?? snapshot?.description;
  const requirements = detail?.requirements ?? snapshot?.requirements ?? [];
  const isClosed = error?.kind === 'closed' || (!detail && snapshot?.status === 'closed');
  const isUnreachable = error?.kind === 'network' || (isOffline && isLoading);

  useEffect(() => {
    if (detail) markFavoriteActive(jobId, detail);
  }, [detail, jobId, markFavoriteActive]);

  useEffect(() => {
    if (error?.kind === 'closed') markFavoriteClosed(jobId);
  }, [error, jobId, markFavoriteClosed]);

  // Bağlantı geri geldiğinde kullanıcı beklemeden güncel bilgi istenir.
  const wasOfflineRef = useRef(isOffline);
  useEffect(() => {
    const isBackOnline = wasOfflineRef.current && !isOffline;
    wasOfflineRef.current = isOffline;
    if (isBackOnline && error?.kind === 'network') retry();
  }, [error, isOffline, retry]);

  const renderNotice = () => {
    if (snapshot && isUnreachable) {
      return (
        <InlineNotice
          icon="cloud-offline-outline"
          message="Çevrimdışı mod — Kaydedilmiş bilgiler gösteriliyor, ilanın güncelliği doğrulanamıyor."
          action={error ? { label: 'Tekrar dene', onPress: retry } : undefined}
        />
      );
    }
    if (error && error.kind !== 'closed' && description !== undefined) {
      return (
        <InlineNotice
          message={`${getErrorTitle(error)}. Kaydedilmiş bilgiler gösteriliyor.`}
          action={{ label: 'Tekrar dene', onPress: retry }}
        />
      );
    }
    return null;
  };

  const renderBody = () => {
    if (description !== undefined) {
      return (
        <>
          <SectionCard title="İlan Açıklaması">
            <Text style={styles.paragraph}>{description}</Text>
          </SectionCard>
          {requirements.length > 0 ? (
            <SectionCard title="Aranan Nitelikler">
              {requirements.map((requirement, index) => (
                <View key={`${index}-${requirement}`} style={styles.requirement}>
                  <Ionicons name="checkmark-circle-outline" size={20} color={colors.primary} />
                  <Text style={styles.requirementText}>{requirement}</Text>
                </View>
              ))}
            </SectionCard>
          ) : null}
        </>
      );
    }
    if (isLoading) {
      return (
        <ActivityIndicator
          style={styles.loading}
          size="large"
          color={colors.primary}
          accessibilityLabel="İlan ayrıntıları yükleniyor"
        />
      );
    }
    if (isClosed || !error) return null;
    if (snapshot && error.kind === 'network') {
      return (
        <SectionCard title="İlan Açıklaması">
          <Text style={styles.paragraph}>
            Bu ilanın açıklaması henüz telefona kaydedilmedi. Bağlantı kurulduğunda yüklenecek.
          </Text>
        </SectionCard>
      );
    }
    return (
      <StatusMessage
        icon={error.kind === 'network' ? 'cloud-offline-outline' : 'alert-circle-outline'}
        title={getErrorTitle(error)}
        description={error.message}
        action={{ label: 'Tekrar dene', onPress: retry }}
      />
    );
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable
          accessibilityLabel="Geri"
          accessibilityRole="button"
          onPress={navigation.goBack}
          style={styles.headerButton}
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>İlan Detayı</Text>
        <View style={styles.headerSide}>
          {/* Yayından kaldırılan ilan favoriden çıkarılabilir ama yeniden eklenemez. */}
          {job && (isSaved || !isClosed) ? (
            <FavoriteButton
              isFavorite={isSaved}
              jobTitle={job.title}
              onPress={() => toggleFavorite(job)}
            />
          ) : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {renderNotice()}
        {isClosed ? (
          <ClosedNotice onRemoveFavorite={isSaved && job ? () => toggleFavorite(job) : undefined} />
        ) : null}
        {job ? <JobOverview job={job} /> : null}
        {renderBody()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.textPrimary,
  },
  headerSide: {
    width: 44,
    height: 44,
  },
  content: {
    flexGrow: 1,
    gap: 12,
    padding: 16,
  },
  paragraph: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.textSecondary,
  },
  requirement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  requirementText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  loading: {
    paddingVertical: 40,
  },
});
