import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { ScreenPlaceholder } from '../components/ScreenPlaceholder';
import type { FavoritesStackParamList } from '../navigation/types';

type FavoritesScreenProps = NativeStackScreenProps<FavoritesStackParamList, 'Favorites'>;

export function FavoritesScreen({ navigation }: FavoritesScreenProps) {
  return (
    <ScreenPlaceholder
      title="Favori ilanların"
      description="Kaydettiğin ilanlar burada yer alacak."
      action={{
        label: 'Örnek favoriyi aç',
        onPress: () => navigation.navigate('JobDetail', { jobId: 2 }),
      }}
    />
  );
}
