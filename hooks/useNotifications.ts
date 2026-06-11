import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/hooks/useSession';

// Push notifications are not supported on web — skip all setup
if (Platform.OS !== 'web') {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Notifications = require('expo-notifications');
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export function useNotifications() {
  const { user } = useSession();
  const router = useRouter();
  // Keep the ref typed loosely so we avoid importing Notifications types on web
  const responseListener = useRef<{ remove: () => void } | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web' || !user) return;

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Notifications = require('expo-notifications');

    registerForPushNotifications(user.id);

    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response: { notification: { request: { content: { data: Record<string, string> | undefined } } } }) => {
        const data = response.notification.request.content.data;
        if (!data) return;
        if (data.matchId)       router.push(`/match/${data.matchId}`);
        else if (data.leagueId) router.push(`/league/${data.leagueId}`);
        else if (data.groupId)  router.push(`/predict-group/${data.groupId}`);
      },
    );

    return () => { responseListener.current?.remove(); };
  }, [user, router]);
}

async function registerForPushNotifications(userId: string) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Notifications = require('expo-notifications');

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return;

  let token: string;
  try {
    const result = await Notifications.getExpoPushTokenAsync({
      projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID,
    });
    token = result.data;
  } catch {
    return;
  }

  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any)
    .from('push_tokens')
    .upsert({ user_id: userId, token, platform }, { onConflict: 'user_id,token' });
}
