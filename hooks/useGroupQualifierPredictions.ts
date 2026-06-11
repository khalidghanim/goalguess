import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/hooks/useSession';
import type { GroupQualifierPrediction } from '@/types/models';

export function useGroupQualifierPrediction(groupId: string) {
  const { user } = useSession();
  return useQuery<GroupQualifierPrediction | null>({
    queryKey: ['group-qualifier', groupId, user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('group_qualifier_predictions')
        .select('*')
        .eq('group_id', groupId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!groupId,
  });
}

export function useAllGroupQualifierPredictions() {
  const { user } = useSession();
  return useQuery<GroupQualifierPrediction[]>({
    queryKey: ['group-qualifiers-all', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('group_qualifier_predictions')
        .select('*')
        .eq('user_id', user.id);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });
}

export function useUpsertGroupQualifierPrediction() {
  const queryClient = useQueryClient();
  const { user } = useSession();

  return useMutation({
    mutationFn: async ({
      groupId,
      firstPlaceTeamId,
      secondPlaceTeamId,
    }: {
      groupId: string;
      firstPlaceTeamId: string;
      secondPlaceTeamId: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('group_qualifier_predictions')
        .upsert(
          {
            user_id: user.id,
            group_id: groupId,
            first_place_team_id: firstPlaceTeamId,
            second_place_team_id: secondPlaceTeamId,
          },
          { onConflict: 'user_id,group_id' },
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['group-qualifier', variables.groupId] });
      queryClient.invalidateQueries({ queryKey: ['group-qualifiers-all'] });
    },
  });
}
