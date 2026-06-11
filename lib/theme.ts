export const Colors = {
  primary: '#1A56DB',
  primaryLight: '#EBF0FF',
  primaryDark: '#1044B2',
  accent: '#F59E0B',
  accentLight: '#FEF3C7',
  live: '#DC2626',
  liveLight: '#FEE2E2',
  success: '#059669',
  successLight: '#D1FAE5',
  warning: '#D97706',
  warningLight: '#FEF3C7',

  bg: '#F1F5F9',
  card: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',

  text: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',
} as const;

export const Gradients = {
  hero:       ['#1044B2', '#1A56DB', '#2563EB'] as const,
  heroLive:   ['#7C1010', '#B91C1C', '#DC2626'] as const,
  heroAccent: ['#92400E', '#B45309', '#D97706'] as const,
  card:       ['#FFFFFF', '#F8FAFC'] as const,
  gold:       ['#D97706', '#F59E0B', '#FCD34D'] as const,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#1A56DB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
} as const;
