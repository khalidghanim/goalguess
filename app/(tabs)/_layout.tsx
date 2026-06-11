import { useState } from 'react';
import { Platform, Pressable } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMatchRealtime } from '@/hooks/useRealtime';
import { DrawerMenu } from '@/components/shared/DrawerMenu';
import { Colors } from '@/lib/theme';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

function tabIcon(focused: boolean, active: IoniconsName, inactive: IoniconsName) {
  return ({ color, size }: { color: string; size: number }) => (
    <Ionicons name={focused ? active : inactive} size={size} color={color} />
  );
}

function MenuButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      style={{ paddingHorizontal: 16 }}
      accessibilityRole="button"
      accessibilityLabel="Open menu"
    >
      <Ionicons name="menu" size={24} color={Colors.text} />
    </Pressable>
  );
}

export default function TabsLayout() {
  useMatchRealtime();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const sharedHeader = {
    headerLeft: () => <MenuButton onPress={() => setDrawerOpen(true)} />,
  };

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: true,
          tabBarActiveTintColor: Colors.primary,
          tabBarInactiveTintColor: Colors.textMuted,
          tabBarStyle: {
            backgroundColor: Colors.card,
            borderTopColor: Colors.border,
            borderTopWidth: 1,
            // iPhone home-indicator padding on native; compact on web
            height:        Platform.OS === 'web' ? 56 : 84,
            paddingBottom: Platform.OS === 'web' ? 6  : 28,
            paddingTop: 8,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
          headerStyle: { backgroundColor: Colors.card },
          headerTitleStyle: { fontWeight: '700', fontSize: 17, color: Colors.text },
          headerShadowVisible: false,
          headerTintColor: Colors.primary,
          ...sharedHeader,
        }}
      >
        {/* ── 4 visible tabs ── */}
        <Tabs.Screen
          name="index"
          options={{
            title: 'GoalGuess',
            tabBarLabel: 'Home',
            tabBarIcon: ({ focused, color, size }) =>
              tabIcon(focused, 'home', 'home-outline')({ color, size }),
          }}
        />
        <Tabs.Screen
          name="fixtures"
          options={{
            title: 'Fixtures',
            tabBarLabel: 'Fixtures',
            tabBarIcon: ({ focused, color, size }) =>
              tabIcon(focused, 'calendar', 'calendar-outline')({ color, size }),
          }}
        />
        <Tabs.Screen
          name="predictions"
          options={{
            title: 'My Picks',
            tabBarLabel: 'My Picks',
            tabBarIcon: ({ focused, color, size }) =>
              tabIcon(focused, 'bulb', 'bulb-outline')({ color, size }),
          }}
        />
        <Tabs.Screen
          name="leagues"
          options={{
            title: 'Leagues',
            tabBarLabel: 'Leagues',
            tabBarIcon: ({ focused, color, size }) =>
              tabIcon(focused, 'trophy', 'trophy-outline')({ color, size }),
          }}
        />

        {/* ── Hidden from tab bar, accessible via drawer ── */}
        <Tabs.Screen
          name="groups"
          options={{ href: null, title: 'Groups' }}
        />
        <Tabs.Screen
          name="bracket"
          options={{ href: null, title: 'Bracket' }}
        />
      </Tabs>

      <DrawerMenu open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
