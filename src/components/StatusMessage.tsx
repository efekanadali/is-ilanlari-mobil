import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import { Button } from './Button';

interface StatusMessageProps {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  description: string;
  action?: { label: string; onPress: () => void };
}

/** Liste yerine gösterilen tam alan hata ve boş sonuç mesajı. */
export function StatusMessage({ icon, title, description, action }: StatusMessageProps) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={44} color={colors.textMuted} />
      <View style={styles.texts} accessibilityLiveRegion="polite">
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      {action ? <Button label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 20,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    gap: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.textPrimary,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: colors.textSecondary,
  },
});
