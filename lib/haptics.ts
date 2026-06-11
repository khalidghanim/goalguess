import { Platform } from 'react-native';

type ImpactStyle = 'light' | 'medium' | 'heavy';
type NotifyType = 'success' | 'warning' | 'error';

export const Impact = { Light: 'light', Medium: 'medium', Heavy: 'heavy' } as const satisfies Record<string, ImpactStyle>;
export const Notify = { Success: 'success', Warning: 'warning', Error: 'error' } as const satisfies Record<string, NotifyType>;

export function hapticImpact(style: ImpactStyle = Impact.Light) {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = require('expo-haptics');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle[capitalize(style) as keyof typeof Haptics.ImpactFeedbackStyle]).catch(() => {});
  } catch {}
}

export function hapticNotify(type: NotifyType = Notify.Success) {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = require('expo-haptics');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType[capitalize(type) as keyof typeof Haptics.NotificationFeedbackType]).catch(() => {});
  } catch {}
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
