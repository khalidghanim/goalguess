import { Tabs } from 'expo-router';
import { useMatchRealtime } from '@/hooks/useRealtime';

export default function TabsLayout() {
  useMatchRealtime();

  return (
    <Tabs screenOptions={{ headerShown: true }}>
      <Tabs.Screen name="index"       options={{ title: 'Home',        tabBarLabel: 'Home'        }} />
      <Tabs.Screen name="fixtures"    options={{ title: 'Fixtures',    tabBarLabel: 'Fixtures'    }} />
      <Tabs.Screen name="groups"      options={{ title: 'Groups',      tabBarLabel: 'Groups'      }} />
      <Tabs.Screen name="bracket"     options={{ title: 'Bracket',     tabBarLabel: 'Bracket'     }} />
      <Tabs.Screen name="predictions" options={{ title: 'Predictions', tabBarLabel: 'Predictions' }} />
      <Tabs.Screen name="leagues"     options={{ title: 'Leagues',     tabBarLabel: 'Leagues'     }} />
    </Tabs>
  );
}
