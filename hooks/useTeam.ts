import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { isMockMode, MOCK_TEAMS, MOCK_GROUPS, MOCK_MATCHES_WITH_RELATIONS } from '@/lib/mockData';
import type { Team } from '@/types/models';
import type { TeamWithGroup } from '@/types/queries';
import type { MatchWithRelations } from '@/types/queries';

export function useTeam(id: string) {
  return useQuery<TeamWithGroup>({
    queryKey: ['team', id],
    queryFn: async () => {
      if (isMockMode) {
        const team = MOCK_TEAMS.find((t) => t.id === id);
        if (!team) throw new Error('Team not found');
        return {
          ...team,
          group: MOCK_GROUPS.find((g) => g.id === team.group_id) ?? null,
        };
      }
      const { data, error } = await supabase
        .from('teams')
        .select(`
          id, name, short_name, flag_url, group_id, created_at,
          group:group_id ( id, competition_id, name, created_at )
        `)
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as unknown as TeamWithGroup;
    },
    enabled: !!id,
  });
}

export function useAllTeams() {
  return useQuery<Team[]>({
    queryKey: ['teams-all'],
    queryFn: async () => {
      if (isMockMode) return MOCK_TEAMS;
      const { data, error } = await supabase
        .from('teams')
        .select('id, name, short_name, flag_url, group_id, created_at')
        .not('group_id', 'is', null)
        .order('name', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useTeamMatches(teamId: string) {
  return useQuery<MatchWithRelations[]>({
    queryKey: ['team-matches', teamId],
    queryFn: async () => {
      if (isMockMode) {
        return MOCK_MATCHES_WITH_RELATIONS.filter(
          (m) => m.home_team_id === teamId || m.away_team_id === teamId
        );
      }
      const MATCH_SELECT = `
        id, competition_id, home_team_id, away_team_id, venue_id, group_id,
        round, scheduled_at, status, home_score, away_score, match_day, created_at,
        home_team:home_team_id ( id, name, short_name, flag_url, group_id, created_at ),
        away_team:away_team_id ( id, name, short_name, flag_url, group_id, created_at ),
        venue:venue_id ( id, name, city, country, capacity, created_at ),
        group:group_id ( id, competition_id, name, created_at )
      `;
      const { data, error } = await supabase
        .from('matches')
        .select(MATCH_SELECT)
        .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
        .order('scheduled_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as MatchWithRelations[];
    },
    enabled: !!teamId,
  });
}
