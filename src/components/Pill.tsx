import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';

interface PillProps {
  label: string;
  tone?: 'neutral' | 'salary';
}

export function Pill({ label, tone = 'neutral' }: PillProps) {
  const isSalary = tone === 'salary';
  return (
    <View style={[styles.pill, isSalary && styles.salaryPill]}>
      <Text style={[styles.label, isSalary && styles.salaryLabel]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.surfaceMuted,
    backgroundColor: colors.surfaceMuted,
  },
  salaryPill: {
    borderColor: colors.salaryBorder,
    backgroundColor: colors.salaryBackground,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  salaryLabel: {
    fontWeight: '700',
    color: colors.salaryText,
  },
});
