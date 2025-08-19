import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from 'react-native-paper';

import DashboardScreen from '../screens/DashboardScreen';
import HazardRegistryScreen from '../screens/HazardRegistryScreen';
import ActionsScreen from '../screens/ActionsScreen';
import ComplianceScreen from '../screens/ComplianceScreen';
import ReportsScreen from '../screens/ReportsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import HazardDetailScreen from '../screens/HazardDetailScreen';
import ActionDetailScreen from '../screens/ActionDetailScreen';
import AddHazardScreen from '../screens/AddHazardScreen';
import AddActionScreen from '../screens/AddActionScreen';

export type RootStackParamList = {
  MainTabs: undefined;
  HazardDetail: { hazardId: string };
  ActionDetail: { actionId: string };
  AddHazard: { hazardId?: string };
  AddAction: { hazardId?: string; actionId?: string };
};

export type TabParamList = {
  Dashboard: undefined;
  Hazards: undefined;
  Actions: undefined;
  Compliance: undefined;
  Reports: undefined;
  Settings: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const TabNavigator = () => {
  const theme = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case 'Dashboard':
              iconName = focused ? 'grid' : 'grid-outline';
              break;
            case 'Hazards':
              iconName = focused ? 'warning' : 'warning-outline';
              break;
            case 'Actions':
              iconName = focused ? 'checkmark-circle' : 'checkmark-circle-outline';
              break;
            case 'Compliance':
              iconName = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
              break;
            case 'Reports':
              iconName = focused ? 'bar-chart' : 'bar-chart-outline';
              break;
            case 'Settings':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
            default:
              iconName = 'circle';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outline,
        },
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTintColor: theme.colors.onSurface,
        headerTitleStyle: {
          fontWeight: '600',
        },
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DashboardScreen}
        options={{ title: 'SMS Dashboard' }}
      />
      <Tab.Screen 
        name="Hazards" 
        component={HazardRegistryScreen}
        options={{ title: 'Hazard Registry' }}
      />
      <Tab.Screen 
        name="Actions" 
        component={ActionsScreen}
        options={{ title: 'Action Tracker' }}
      />
      <Tab.Screen 
        name="Compliance" 
        component={ComplianceScreen}
        options={{ title: 'Compliance' }}
      />
      <Tab.Screen 
        name="Reports" 
        component={ReportsScreen}
        options={{ title: 'Reports' }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator = () => {
  const theme = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTintColor: theme.colors.onSurface,
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      <Stack.Screen 
        name="MainTabs" 
        component={TabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="HazardDetail" 
        component={HazardDetailScreen}
        options={{ title: 'Hazard Details' }}
      />
      <Stack.Screen 
        name="ActionDetail" 
        component={ActionDetailScreen}
        options={{ title: 'Action Details' }}
      />
      <Stack.Screen 
        name="AddHazard" 
        component={AddHazardScreen}
        options={({ route }) => ({ 
          title: route.params?.hazardId ? 'Edit Hazard' : 'Report Hazard' 
        })}
      />
      <Stack.Screen 
        name="AddAction" 
        component={AddActionScreen}
        options={({ route }) => ({ 
          title: route.params?.actionId ? 'Edit Action' : 'Create Action' 
        })}
      />
    </Stack.Navigator>
  );
};