import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import {
  isMockMode,
  MOCK_GROUPS,
  MOCK_STANDINGS_WITH_TEAMS,
} from '@/lib/mockData';
import type { Group } from '@/types/models';
import type { GroupStandingWithTeam } from '@/types/queries';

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
