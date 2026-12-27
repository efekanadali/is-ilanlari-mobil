import type { NavigatorScreenParams } from '@react-navigation/native';

export type JobDetailParams = { jobId: number };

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
