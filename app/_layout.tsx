import { useEffect } from 'react';
import { Linking, Platform } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { LoadingState } from '@/components/shared/LoadingState';
import { useNotifications } from '@/hooks/useNotifications';
import { Colors } from '@/lib/theme';

// @sentry/react-native uses native modules — skip initialisation on web
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Sentry = require('@sentry/react-native');
    Sentry.init({
      dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
      enabled: process.env.EXPO_PUBLIC_APP_ENV !== 'development',
    });
  } catch {}
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: 2,
    },
  },
});

function AuthGate() {
  const router = useRouter();
  const segments = useSegments();
  const { session, isLoading, setSession } = useAuthStore();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession);
    });

    return () => subscription.unsubscribe();
  }, [setSession]);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === 'auth';

    if (!session && !inAuthGroup) {
      router.replace('/auth/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)/');
    }
  }, [session, isLoading, segments, router]);

  // Deep link: goalguess://league/join?code=XXXXXX  (native only)
  useEffect(() => {
    if (Platform.OS === 'web') return;

    function handleUrl(url: string) {
      try {
        const parsed = new URL(url);
        if (parsed.pathname === '/league/join' || parsed.host === 'league') {
          const code = parsed.searchParams.get('code');
          if (code && session) router.push(`/league/join?code=${code}`);
        }
      } catch {
        // ignore malformed URLs
      }
    }

    Linking.getInitialURL().then((url) => { if (url) handleUrl(url); });
    const sub = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    return () => sub.remove();
  }, [session, router]);

  useNotifications();

  if (isLoading) {
    return <LoadingState message="Loading..." />;
  }

  const stackHeader = {
    headerShown: true,
    headerStyle: { backgroundColor: Colors.card },
    headerTitleStyle: { fontWeight: '700' as const, fontSize: 17, color: Colors.text },
    headerTintColor: Colors.primary,
    headerShadowVisible: false,
    headerBackTitle: '',
  };

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="auth" options={{ headerShown: false }} />

      <Stack.Screen name="match/[id]"              options={{ ...stackHeader, title: 'Match Details' }} />
      <Stack.Screen name="team/[id]"               options={{ ...stackHeader, title: 'Team' }} />
      <Stack.Screen name="predict/[matchId]"       options={{ ...stackHeader, title: 'Predict Match' }} />
      <Stack.Screen name="predict-group/[groupId]" options={{ ...stackHeader, title: 'Group Prediction' }} />
      <Stack.Screen name="tournament-winner"       options={{ ...stackHeader, title: 'Tournament Winner' }} />
      <Stack.Screen name="league/[id]"             options={{ ...stackHeader, title: 'League' }} />
      <Stack.Screen name="league/create"           options={{ ...stackHeader, title: 'Create League' }} />
      <Stack.Screen name="league/join"             options={{ ...stackHeader, title: 'Join League' }} />
      <Stack.Screen name="admin"                   options={{ ...stackHeader, title: 'Admin' }} />
      <Stack.Screen name="profile"                 options={{ ...stackHeader, title: 'My Profile' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthGate />
    </QueryClientProvider>
  );
}
