import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import type { JobSummary } from '../types/job';
import { formatSalaryRange } from '../utils/formatters';
import { FavoriteButton } from './FavoriteButton';
import { Pill } from './Pill';

interface JobCardProps {
  job: JobSummary;
  isFavorite: boolean;
  /** Yayından kaldırılan favoriler rozetle ve soluk gösterilir. */
  isClosed?: boolean;
  /** Kart yeniden çizilmesin diye sabit referanslı callback'ler beklenir. */
  onPress: (job: JobSummary) => void;
  onToggleFavorite: (job: JobSummary) => void;
}

function JobCardComponent({
  job,
  isFavorite,
  isClosed = false,
  onPress,
  onToggleFavorite,
}: JobCardProps) {
  const salary = formatSalaryRange(job.salaryRange);

  return (
    <View style={[styles.card, isClosed && styles.cardClosed]}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="İlan detayını açar"
        onPress={() => onPress(job)}
        style={({ pressed }) => [styles.content, pressed && styles.contentPressed]}
      >
        <View style={styles.heading}>
          {isClosed ? (
            <View style={styles.closedBadge}>
              <Pill label="Yayından Kaldırıldı" tone="danger" />
            </View>
          ) : null}
          <Text style={[styles.title, isClosed && styles.titleClosed]} numberOfLines={2}>
            {job.title}
          </Text>
          <Text style={styles.company} numberOfLines={1}>
            {job.company}
          </Text>
        </View>
        <View style={styles.pills}>
          <Pill label={job.city} tone={isClosed ? 'outline' : 'neutral'} />
          <Pill label={job.workType} tone={isClosed ? 'outline' : 'neutral'} />
          {salary ? <Pill label={salary} tone={isClosed ? 'outline' : 'salary'} /> : null}
        </View>
      </Pressable>
      {/* Ekran okuyucular iç içe düğmelere ulaşamadığı için kalp, kartın kardeşi olarak durur. */}
      <View style={styles.favorite}>
        <FavoriteButton
          isFavorite={isFavorite}
          jobTitle={job.title}
          onPress={() => onToggleFavorite(job)}
        />
      </View>
    </View>
  );
}

export const JobCard = memo(JobCardComponent);

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardClosed: {
    backgroundColor: colors.surfaceMuted,
  },
  content: {
    gap: 14,
    padding: 16,
  },
  contentPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  heading: {
    gap: 4,
    paddingRight: 44,
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  titleClosed: {
    color: colors.textSecondary,
  },
  closedBadge: {
    marginBottom: 4,
    alignItems: 'flex-start',
  },
  company: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  favorite: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
});
