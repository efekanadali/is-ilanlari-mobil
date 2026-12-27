import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';

interface PillProps {
  label: string;
  tone?: 'neutral' | 'outline' | 'salary' | 'danger';
  icon?: ComponentProps<typeof Ionicons>['name'];
}

const TONES = {
  neutral: {
    border: colors.surfaceMuted,
    background: colors.surfaceMuted,
    text: colors.textSecondary,
  },
  outline: { border: colors.border, background: colors.surface, text: colors.textSecondary },
  salary: {
    border: colors.salaryBorder,
    background: colors.salaryBackground,
    text: colors.salaryText,
  },
  danger: {
    border: colors.dangerBorder,
    background: colors.dangerBackground,
    text: colors.dangerText,
  },
} as const;

export function Pill({ label, tone = 'neutral', icon }: PillProps) {
  const { border, background, text } = TONES[tone];
  return (
    <View style={[styles.pill, { borderColor: border, backgroundColor: background }]}>
      {icon ? <Ionicons name={icon} size={13} color={text} /> : null}
      <Text style={[styles.label, { color: text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
