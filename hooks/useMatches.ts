import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { isMockMode, MOCK_MATCHES_WITH_RELATIONS } from '@/lib/mockData';
import type { MatchWithRelations } from '@/types/queries';

const MATCH_SELECT = `
  id, competition_id, home_team_id, away_team_id, venue_id, group_id,
  round, scheduled_at, status, home_score, away_score, match_day, created_at,
  home_team:home_team_id ( id, name, short_name, flag_url, group_id, created_at ),
  away_team:away_team_id ( id, name, short_name, flag_url, group_id, created_at ),
  venue:venue_id ( id, name, city, country, capacity, created_at ),
  group:group_id ( id, competition_id, name, created_at )
`;

export interface MatchFilters {
  round?: string;
  groupId?: string;
  status?: string;
}

export function useMatches(filters?: MatchFilters) {
  return useQuery<MatchWithRelations[]>({
    queryKey: ['matches', filters ?? null],
    queryFn: async () => {
      if (isMockMode) {
        let results = MOCK_MATCHES_WITH_RELATIONS;
        if (filters?.round) results = results.filter((m) => m.round === filters.round);
        if (filters?.groupId) results = results.filter((m) => m.group_id === filters.groupId);
        if (filters?.status) results = results.filter((m) => m.status === filters.status);
        return results;
      }

      let query = supabase
        .from('matches')
        .select(MATCH_SELECT)
        .order('scheduled_at', { ascending: true });

      if (filters?.round) query = query.eq('round', filters.round);
      if (filters?.groupId) query = query.eq('group_id', filters.groupId);
      if (filters?.status) query = query.eq('status', filters.status);

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as MatchWithRelations[];
    },
  });
}

export function useMatch(id: string) {
  return useQuery<MatchWithRelations>({
    queryKey: ['match', id],
    queryFn: async () => {
      if (isMockMode) {
        const match = MOCK_MATCHES_WITH_RELATIONS.find((m) => m.id === id);
        if (!match) throw new Error('Match not found');
        return match;
      }

      const { data, error } = await supabase
        .from('matches')
        .select(MATCH_SELECT)
        .eq('id', id)
        .single();

      if (error) throw error;
      return data as unknown as MatchWithRelations;
    },
    enabled: !!id,
  });
}
