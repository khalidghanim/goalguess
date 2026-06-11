import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';

// ─── Phone OTP ────────────────────────────────────────────────────────────────

export async function signInWithPhone(phone: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithOtp({ phone });
  return { error: error?.message ?? null };
}

export async function verifyPhoneOtp(phone: string, token: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.verifyOtp({ phone, token, type: 'sms' });
  return { error: error?.message ?? null };
}

// Apple Sign-In is only available on native iOS
export const isAppleAuthAvailable = Platform.OS === 'ios';

// ─── Apple Sign-In (iOS native only) ─────────────────────────────────────────

export async function signInWithApple(): Promise<{ error: string | null }> {
  if (Platform.OS !== 'ios') return { error: 'Apple Sign-In is only available on iOS.' };

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const AppleAuthentication = require('expo-apple-authentication');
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

// ─── Google Sign-In ───────────────────────────────────────────────────────────

export async function signInWithGoogle(): Promise<{ error: string | null }> {
  try {
    if (Platform.OS === 'web') {
      // On web, Supabase redirects the browser to Google and back to /auth/callback.
      // detectSessionInUrl:true in supabase.ts picks up the auth code automatically.
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      return { error: error?.message ?? null };
    }

    // Native: open an in-app browser session, then exchange the auth code
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const WebBrowser = require('expo-web-browser');
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Linking = require('expo-linking');

    WebBrowser.maybeCompleteAuthSession();

    const redirectTo = Linking.createURL('/auth/callback');
    const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    });

    if (oauthError || !data.url) {
      return { error: oauthError?.message ?? 'Failed to get Google sign-in URL.' };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== 'success') return { error: null }; // user dismissed

    const { error: sessionError } = await supabase.auth.exchangeCodeForSession(result.url);
    return { error: sessionError?.message ?? null };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Google sign-in failed.' };
  }
}
