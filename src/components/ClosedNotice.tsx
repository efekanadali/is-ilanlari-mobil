import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';

interface ClosedNoticeProps {
  /** Yalnızca ilan favorilerdeyse verilir. */
  onRemoveFavorite?: () => void;
}

export function ClosedNotice({ onRemoveFavorite }: ClosedNoticeProps) {
  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      <View style={styles.titleRow}>
        <Ionicons name="close-circle" size={24} color={colors.dangerText} />
        <Text style={styles.title} accessibilityRole="header">
          Bu ilan yayından kaldırıldı
        </Text>
      </View>
      <Text style={styles.description}>İlan artık başvuruya açık değil.</Text>
      {onRemoveFavorite ? (
        <Pressable accessibilityRole="button" onPress={onRemoveFavorite} style={styles.button}>
          <Text style={styles.buttonLabel}>Favorilerden çıkar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerBackground,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: colors.dangerText,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  button: {
    minHeight: 44,
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.surface,
  },
  buttonLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.dangerText,
  },
});
