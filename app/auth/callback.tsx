import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { LoadingState } from '@/components/shared/LoadingState';

/**
 * OAuth callback handler — reached after Google (or any provider) redirects back.
 *
 * Web:    Supabase's detectSessionInUrl:true automatically exchanges the code
 *         from the URL. We wait for onAuthStateChange, then navigate to the app.
 *
 * Native: The in-app browser captures the redirect before this screen is shown.
 *         exchangeCodeForSession() is called directly in lib/auth.ts via the
 *         WebBrowser result URL. This screen acts as a fallback for deep-link
 *         edge cases where the app is cold-launched into /auth/callback.
 */
export default function AuthCallbackScreen() {
  const router = useRouter();

  useEffect(() => {
    if (Platform.OS === 'web') {
      // On web, Supabase already detected the session from the URL hash/query.
      // Poll auth state and redirect once the session is available.
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session) {
          subscription.unsubscribe();
          router.replace('/(tabs)/');
        }
      });

      // Also check for an already-existing session (page refresh edge case)
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          subscription.unsubscribe();
          router.replace('/(tabs)/');
        }
      });

      // Safety: redirect to login after 6 s if nothing resolved
      const timeout = setTimeout(() => {
        subscription.unsubscribe();
        router.replace('/auth/login');
      }, 6_000);

      return () => {
        clearTimeout(timeout);
        subscription.unsubscribe();
      };
    }

    // Native fallback — try to exchange a code from the deep-link URL
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Linking = require('expo-linking');
    const url = Linking.getLinkingURL();
    if (url) {
      supabase.auth.exchangeCodeForSession(url).then(({ error }) => {
        if (error) router.replace('/auth/login');
        // success → onAuthStateChange in _layout.tsx redirects to /(tabs)/
      });
    } else {
      router.replace('/auth/login');
    }
  }, [router]);

  return <LoadingState message="Signing you in…" />;
}
