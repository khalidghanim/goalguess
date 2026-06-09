export const ROUTES = {
  HOME: '/(tabs)/',
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];