import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import type { JobSummary } from '../types/job';
import { formatDate, formatSalaryRange } from '../utils/formatters';
import { Pill } from './Pill';
import { SectionCard } from './SectionCard';

/** Detay ekranının üstündeki özet kartı. */
export function JobOverview({ job }: { job: JobSummary }) {
  const salary = formatSalaryRange(job.salaryRange);
  return (
    <SectionCard>
      <View style={styles.heading}>
        <Text style={styles.title} accessibilityRole="header">
          {job.title}
        </Text>
        <Text style={styles.company}>{job.company}</Text>
      </View>
      <View style={styles.pills}>
        <Pill icon="location-outline" label={job.city} />
        <Pill icon="time-outline" label={job.workType} />
        <Pill icon="calendar-outline" label={formatDate(job.postedAt)} />
      </View>
      {salary ? (
        <View style={styles.salary}>
          <Text style={styles.salaryLabel}>Maaş Aralığı</Text>
          <Text style={styles.salaryValue}>{salary}</Text>
        </View>
      ) : null}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  heading: {
    gap: 4,
  },
  title: {
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  company: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMuted,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  salary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.salaryBorder,
    backgroundColor: colors.salaryBackground,
  },
  salaryLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.salaryText,
  },
  salaryValue: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});
