import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { JobSummary } from '../types/job';

export type JobDetailParams = {
  jobId: number;
  /** Detay yüklenirken gösterilecek, listeden bilinen özet. */
  initialSummary?: JobSummary;
};

export type JobsStackParamList = {
  JobList: undefined;
  JobDetail: JobDetailParams;
};

export type FavoritesStackParamList = {
  Favorites: undefined;
  JobDetail: JobDetailParams;
};

export type RootTabParamList = {
  JobsTab: NavigatorScreenParams<JobsStackParamList> | undefined;
  FavoritesTab: NavigatorScreenParams<FavoritesStackParamList> | undefined;
};

/** Favoriler ekranı, boş durumdan İlanlar sekmesine de geçebilir. */
export type FavoritesScreenProps = CompositeScreenProps<
  NativeStackScreenProps<FavoritesStackParamList, 'Favorites'>,
  BottomTabScreenProps<RootTabParamList>
>;
