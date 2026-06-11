import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/hooks/useSession';
import type { TournamentWinnerPrediction } from '@/types/models';

export function useTournamentWinnerPrediction(competitionId: string) {
  const { user } = useSession();
  return useQuery<TournamentWinnerPrediction | null>({
    queryKey: ['tournament-winner', competitionId, user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('tournament_winner_predictions')
        .select('*')
        .eq('competition_id', competitionId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user && !!competitionId,
  });
}

export function useUpsertTournamentWinnerPrediction() {
  const queryClient = useQueryClient();
  const { user } = useSession();

  return useMutation({
    mutationFn: async ({
      competitionId,
      winnerTeamId,
    }: {
      competitionId: string;
      winnerTeamId: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('tournament_winner_predictions')
        .upsert(
          {
            user_id: user.id,
            competition_id: competitionId,
            winner_team_id: winnerTeamId,
          },
          { onConflict: 'user_id,competition_id' },
        )
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tournament-winner', variables.competitionId] });
    },
  });
}
