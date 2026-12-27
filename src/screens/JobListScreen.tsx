import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { ScreenPlaceholder } from '../components/ScreenPlaceholder';
import type { JobsStackParamList } from '../navigation/types';

type JobListScreenProps = NativeStackScreenProps<JobsStackParamList, 'JobList'>;

export function JobListScreen({ navigation }: JobListScreenProps) {
  return (
    <ScreenPlaceholder
      title="İş ilanları"
      description="İlan listesi burada yer alacak."
      action={{
        label: 'Örnek ilanı aç',
        onPress: () => navigation.navigate('JobDetail', { jobId: 1 }),
      }}
    />
  );
}
