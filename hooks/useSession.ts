import { useAuthStore } from '@/stores/authStore';

export function useSession() {
  const session = useAuthStore((state) => state.session);
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return { session, user, isLoading, isAuthenticated };
}
