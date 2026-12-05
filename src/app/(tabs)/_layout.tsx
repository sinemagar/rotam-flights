import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';

import { colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

function tabBarIcon(active: IconName, inactive: IconName) {
  function TabBarIcon({ focused, size }: { focused: boolean; size: number }) {
    return (
      <Ionicons
        name={focused ? active : inactive}
        color={focused ? colors.accent : colors.textSecondary}
        size={size}
      />
    );
  }
  return TabBarIcon;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        headerTitleStyle: { color: colors.textPrimary },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Uçuşlar', tabBarIcon: tabBarIcon('airplane', 'airplane-outline') }}
      />
      <Tabs.Screen
        name="favorites"
        options={{ title: 'Favoriler', tabBarIcon: tabBarIcon('heart', 'heart-outline') }}
      />
    </Tabs>
  );
}
