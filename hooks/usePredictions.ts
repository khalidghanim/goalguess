import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/hooks/useSession';
import type { Prediction } from '@/types/models';

export interface PredictionWithMatch extends Prediction {
  match: {
    id: string;
    scheduled_at: string;
    status: string;
    home_score: number | null;
    away_score: number | null;
    home_team: { id: string; name: string; short_name: string };
    away_team: { id: string; name: string; short_name: string };
  };
}

const PREDICTION_WITH_MATCH_SELECT = `
  id, user_id, match_id, home_score, away_score, is_locked, locked_at,
  status, points_result, points_exact_score, points_goal_diff, points_scorers, points_total, created_at,
  match:match_id (
    id, scheduled_at, status, home_score, away_score,
    home_team:home_team_id ( id, name, short_name ),
    away_team:away_team_id ( id, name, short_name )
  )
`;

export function useMyPrediction(matchId: string) {
  const { user } = useSession();
  return useQuery<Prediction | null>({
    queryKey: ['prediction', matchId, user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('predictions')
        .select('*')
        .eq('match_id', matchId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!matchId,
  });
}

export function useMyPredictions(statusFilter?: string) {
  const { user } = useSession();
  return useQuery<PredictionWithMatch[]>({
    queryKey: ['predictions', user?.id, statusFilter ?? null],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('predictions')
        .select(PREDICTION_WITH_MATCH_SELECT)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (statusFilter) query = query.eq('status', statusFilter);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as PredictionWithMatch[];
    },
    enabled: !!user,
  });
}

export function useUpsertPrediction() {
  const queryClient = useQueryClient();
  const { user } = useSession();

  return useMutation({
    mutationFn: async ({
      matchId,
      homeScore,
      awayScore,
    }: {
      matchId: string;
      homeScore: number;
      awayScore: number;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await (supabase.from('predictions') as ReturnType<typeof supabase.from>)
        .upsert(
          { user_id: user.id, match_id: matchId, home_score: homeScore, away_score: awayScore },
          { onConflict: 'user_id,match_id' },
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['prediction', variables.matchId] });
      queryClient.invalidateQueries({ queryKey: ['predictions'] });
    },
  });
}
