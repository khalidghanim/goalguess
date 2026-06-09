import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from '@/lib/supabase';
import { LoadingState } from '@/components/shared/LoadingState';

export default function AuthCallbackScreen() {
  const router = useRouter();

  useEffect(() => {
    const url = Linking.getLinkingURL();
    if (url) {
      supabase.auth.exchangeCodeForSession(url).then(({ error }) => {
        if (error) router.replace('/auth/login');
        // on success, root layout onAuthStateChange handles redirect to /(tabs)/
      });
    } else {
      router.replace('/auth/login');
    }
  }, [router]);

  return <LoadingState message="Signing you in..." />;
}
