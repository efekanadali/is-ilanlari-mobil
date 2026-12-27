import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';

import { colors } from '../theme/colors';

interface FavoriteButtonProps {
  isFavorite: boolean;
  jobTitle: string;
  onPress: () => void;
}

export function FavoriteButton({ isFavorite, jobTitle, onPress }: FavoriteButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${jobTitle}: ${isFavorite ? 'favorilerden çıkar' : 'favorilere ekle'}`}
      accessibilityState={{ selected: isFavorite }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isFavorite && styles.buttonActive,
        pressed && styles.buttonPressed,
      ]}
    >
      <Ionicons
        name={isFavorite ? 'heart' : 'heart-outline'}
        size={22}
        color={isFavorite ? colors.favorite : colors.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  buttonActive: {
    backgroundColor: colors.favoriteBackground,
  },
  buttonPressed: {
    opacity: 0.6,
  },
});
