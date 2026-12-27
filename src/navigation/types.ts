import type { NavigatorScreenParams } from '@react-navigation/native';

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
