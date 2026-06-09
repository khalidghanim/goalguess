import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export async function signInWithApple(): Promise<{ error: string | null }> {
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });

    if (!credential.identityToken) {
      return { error: 'Apple did not return an identity token.' };
    }

    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
    });

    return { error: error?.message ?? null };
  } catch (err: unknown) {
    if (err instanceof Error && err.message.includes('ERR_CANCELED')) {
      return { error: null }; // user dismissed — not an error
    }
    return { error: err instanceof Error ? err.message : 'Apple sign-in failed.' };
  }
}

export async function signInWithGoogle(): Promise<{ error: string | null }> {
  try {
    const redirectTo = Linking.createURL('/auth/callback');

    const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: true,
      },
    });

    if (oauthError || !data.url) {
      return { error: oauthError?.message ?? 'Failed to get Google sign-in URL.' };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

    if (result.type !== 'success') {
      return { error: null }; // user dismissed — not an error
    }

    const { error: sessionError } = await supabase.auth.exchangeCodeForSession(result.url);
    return { error: sessionError?.message ?? null };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Google sign-in failed.' };
  }
}

export const isAppleAuthAvailable = Platform.OS === 'ios';
