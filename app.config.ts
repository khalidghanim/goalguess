import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'GoalGuess',
  slug: 'goalguess',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  scheme: 'goalguess',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.goalguess.app',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.goalguess.app',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/favicon.png',
    name: 'GoalGuess',
    shortName: 'GoalGuess',
    description: 'Predict match scores, compete in leagues and follow the 2026 FIFA World Cup.',
    themeColor: '#1A56DB',
    backgroundColor: '#F8FAFC',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-notifications',
    'expo-web-browser',
    'expo-apple-authentication',
    '@sentry/react-native/expo',
  ],
  extra: {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    eas: {
      projectId: '635d38b2-76d1-42e9-9283-b1f9fcff2269',
    },
  },
});
