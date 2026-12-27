import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { colors } from '../theme/colors';

interface CityFilterProps {
  cities: string[];
  selectedCity: string | null;
  onSelect: (city: string | null) => void;
  hasError: boolean;
  onRetry: () => void;
}

interface ChipProps {
  label: string;
  isSelected?: boolean;
  onPress: () => void;
}

function Chip({ label, isSelected = false, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      hitSlop={{ top: 4, bottom: 4 }}
      onPress={onPress}
      style={[styles.chip, isSelected && styles.chipSelected]}
    >
      <Text style={[styles.label, isSelected && styles.labelSelected]}>{label}</Text>
    </Pressable>
  );
}

function CityFilterComponent({
  cities,
  selectedCity,
  onSelect,
  hasError,
  onRetry,
}: CityFilterProps) {
  return (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      <Chip label="Tümü" isSelected={selectedCity === null} onPress={() => onSelect(null)} />
      {cities.map((city) => (
        <Chip
          key={city}
          label={city}
          isSelected={selectedCity === city}
          onPress={() => onSelect(city)}
        />
      ))}
      {hasError ? <Chip label="Şehirler yüklenemedi, tekrar dene" onPress={onRetry} /> : null}
    </ScrollView>
  );
}

export const CityFilter = memo(CityFilterComponent);

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  content: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  chip: {
    height: 40,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  labelSelected: {
    color: colors.onPrimary,
  },
});
