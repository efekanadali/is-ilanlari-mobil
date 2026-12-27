import type { RouteProp } from '@react-navigation/native';

import { ScreenPlaceholder } from '../components/ScreenPlaceholder';
import type { JobsStackParamList } from '../navigation/types';

interface JobDetailScreenProps {
  /** Rota her iki yığında da aynı parametreyi taşır. */
  route: RouteProp<JobsStackParamList, 'JobDetail'>;
}

export function JobDetailScreen({ route }: JobDetailScreenProps) {
  return (
    <ScreenPlaceholder
      title={route.params.initialSummary?.title ?? `İlan no: ${route.params.jobId}`}
      description="İlanın ayrıntıları burada yer alacak."
    />
  );
}
