import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';

interface InlineNoticeProps {
  message: string;
  action: { label: string; onPress: () => void };
}

/** Yüklü listeyi kapatmadan gösterilen kompakt uyarı satırı. */
export function InlineNotice({ message, action }: InlineNoticeProps) {
  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      <Text style={styles.message}>{message}</Text>
      <Pressable accessibilityRole="button" onPress={action.onPress} style={styles.action}>
        <Text style={styles.actionLabel}>{action.label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    backgroundColor: colors.warningBackground,
  },
  message: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    lineHeight: 20,
    color: colors.warningText,
  },
  action: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
});
