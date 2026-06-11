import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/hooks/useSession';

interface Profile {
  display_name: string | null;
}

export function useProfile() {
  const { user } = useSession();
  return useQuery<Profile | null>({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user!.id)
        .maybeSingle();
      return data as Profile | null;
    },
    enabled: !!user,
    staleTime: 30 * 1000,
  });
}

export function useInvalidateProfile() {
  const queryClient = useQueryClient();
  const { user } = useSession();
  return () => queryClient.invalidateQueries({ queryKey: ['profile', user?.id] });
}
