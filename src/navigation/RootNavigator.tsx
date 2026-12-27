import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';

import { FavoritesScreen } from '../screens/FavoritesScreen';
import { JobDetailScreen } from '../screens/JobDetailScreen';
import { JobListScreen } from '../screens/JobListScreen';
import { colors } from '../theme/colors';
import type { FavoritesStackParamList, JobsStackParamList, RootTabParamList } from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();
const JobsStack = createNativeStackNavigator<JobsStackParamList>();
const FavoritesStack = createNativeStackNavigator<FavoritesStackParamList>();

const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.textPrimary,
    border: colors.border,
  },
};

const stackScreenOptions: NativeStackNavigationOptions = {
  headerTintColor: colors.primary,
  headerTitleStyle: { color: colors.textPrimary },
  headerShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal',
};

const jobDetailOptions: NativeStackNavigationOptions = { title: 'İlan Detayı' };

function JobsStackNavigator() {
  return (
    <JobsStack.Navigator screenOptions={stackScreenOptions}>
      <JobsStack.Screen name="JobList" component={JobListScreen} options={{ headerShown: false }} />
      <JobsStack.Screen name="JobDetail" component={JobDetailScreen} options={jobDetailOptions} />
    </JobsStack.Navigator>
  );
}

function FavoritesStackNavigator() {
  return (
    <FavoritesStack.Navigator screenOptions={stackScreenOptions}>
      <FavoritesStack.Screen
        name="Favorites"
        component={FavoritesScreen}
        options={{ title: 'Favoriler' }}
      />
      <FavoritesStack.Screen
        name="JobDetail"
        component={JobDetailScreen}
        options={jobDetailOptions}
      />
    </FavoritesStack.Navigator>
  );
}

export function RootNavigator() {
  return (
    <NavigationContainer theme={navigationTheme}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.tabInactive,
        }}
      >
        <Tab.Screen
          name="JobsTab"
          component={JobsStackNavigator}
          options={{
            title: 'İlanlar',
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? 'briefcase' : 'briefcase-outline'}
                color={color}
                size={size}
              />
            ),
          }}
        />
        <Tab.Screen
          name="FavoritesTab"
          component={FavoritesStackNavigator}
          options={{
            title: 'Favoriler',
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons name={focused ? 'heart' : 'heart-outline'} color={color} size={size} />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
