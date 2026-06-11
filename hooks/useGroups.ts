import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { computeSimulatedStandings, type SimulatedTeamRow } from '@/lib/scoring';
import { useSession } from '@/hooks/useSession';
import {
  isMockMode,
  MOCK_GROUPS,
  MOCK_STANDINGS_WITH_TEAMS,
} from '@/lib/mockData';
import type { Group } from '@/types/models';
import type { GroupStandingWithTeam } from '@/types/queries';

export type { SimulatedTeamRow };

export function useGroups() {
  return useQuery<Group[]>({
    queryKey: ['groups'],
    queryFn: async () => {
      if (isMockMode) return MOCK_GROUPS;
      const { data, error } = await supabase
        .from('groups')
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/**
 * Derives simulated group standings from the current user's predicted match scores.
 * Only matches that the user has predicted are counted (unpredicted = not yet played).
 * Returns the sorted table plus the total number of group matches so the UI can
 * show "X / Y predictions made".
 */
export function usePredictedGroupStandings(groupId: string) {
  const { user } = useSession();

  return useQuery<{ rows: SimulatedTeamRow[]; total: number; predicted: number }>({
    queryKey: ['predicted-standings', groupId, user?.id],
    queryFn: async () => {
      // 1. Group matches (only group-stage rounds)
      const { data: matches, error: mErr } = await supabase
        .from('matches')
        .select('id, home_team_id, away_team_id')
        .eq('group_id', groupId);
      if (mErr) throw mErr;

      const allMatches = (matches ?? []) as {
        id: string; home_team_id: string; away_team_id: string;
      }[];
      const matchIds = allMatches.map((m) => m.id);

      // 2. User's predictions for these matches
      const { data: preds, error: pErr } = await supabase
        .from('predictions')
        .select('match_id, home_score, away_score')
        .eq('user_id', user!.id)
        .in('match_id', matchIds.length ? matchIds : ['00000000-0000-0000-0000-000000000000']);
      if (pErr) throw pErr;

      const predictions = (preds ?? []) as {
        match_id: string; home_score: number | null; away_score: number | null;
      }[];

      // 3. Teams (via group_standings so we get flag_url etc.)
      const { data: standings, error: sErr } = await supabase
        .from('group_standings')
        .select('team:team_id ( id, name, short_name, flag_url )')
        .eq('group_id', groupId)
        .order('position', { ascending: true, nullsFirst: false });
      if (sErr) throw sErr;

      const teams = (standings ?? []).map(
        (s) => (s as unknown as { team: SimulatedTeamRow['team'] }).team,
      );

      const rows = computeSimulatedStandings(teams, allMatches, predictions);
      return { rows, total: allMatches.length, predicted: predictions.length };
    },
    enabled: !!groupId && !!user,
  });
}

export function useGroupStandings(groupId: string) {
  return useQuery<GroupStandingWithTeam[]>({
    queryKey: ['standings', groupId],
    queryFn: async () => {
      if (isMockMode) {
        return MOCK_STANDINGS_WITH_TEAMS.filter((s) => s.group_id === groupId);
      }
      const { data, error } = await supabase
        .from('group_standings')
        .select(`
          id, group_id, team_id, played, won, drawn, lost,
          goals_for, goals_against, goal_difference, points, position, created_at,
          team:team_id ( id, name, short_name, flag_url, group_id, created_at )
        `)
        .eq('group_id', groupId)
        .order('position', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as unknown as GroupStandingWithTeam[];
    },
    enabled: !!groupId,
  });
}
