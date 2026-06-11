import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/hooks/useSession';
import type { League, LeagueMember, Profile } from '@/types/models';

export interface LeaderboardEntry extends LeagueMember {
  profile: Pick<Profile, 'display_name' | 'avatar_url'>;
}

export interface LeagueWithMeta extends League {
  member_count: number;
  my_rank: number | null;
  my_points: number;
}

// ─── Queries ────────────────────────────────────────────────────────────────

export function useMyLeagues() {
  const { user } = useSession();
  return useQuery<LeagueWithMeta[]>({
    queryKey: ['leagues', 'mine', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('league_members')
        .select(`
          rank,
          total_points,
          league:league_id (
            id, name, owner_id, competition_id, join_code, is_public, created_at
          )
        `)
        .eq('user_id', user.id)
        .order('joined_at', { ascending: true });
      if (error) throw error;

      const rows = (data ?? []) as unknown as Array<{
        rank: number | null;
        total_points: number;
        league: League;
      }>;

      // For each league, fetch member count
      const leagueIds = rows.map((r) => r.league.id);
      if (leagueIds.length === 0) return [];

      const { data: counts } = await supabase
        .from('league_members')
        .select('league_id')
        .in('league_id', leagueIds);

      const countMap: Record<string, number> = {};
      (counts ?? []).forEach((c: { league_id: string }) => {
        countMap[c.league_id] = (countMap[c.league_id] ?? 0) + 1;
      });

      return rows.map((r) => ({
        ...r.league,
        member_count: countMap[r.league.id] ?? 1,
        my_rank: r.rank,
        my_points: r.total_points,
      }));
    },
    enabled: !!user,
  });
}

export function useLeague(leagueId: string) {
  return useQuery<League | null>({
    queryKey: ['league', leagueId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leagues')
        .select('*')
        .eq('id', leagueId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!leagueId,
  });
}

export function useLeagueByCode(code: string) {
  return useQuery<League | null>({
    queryKey: ['league', 'code', code],
    queryFn: async () => {
      if (!code || code.length < 6) return null;
      const { data, error } = await supabase
        .from('leagues')
        .select('*')
        .eq('join_code', code.toUpperCase())
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: code.length === 6,
  });
}

export function useLeaderboard(leagueId: string) {
  return useQuery<LeaderboardEntry[]>({
    queryKey: ['leaderboard', leagueId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('league_members')
        .select(`
          id, league_id, user_id, total_points, rank, joined_at, created_at,
          profile:user_id ( display_name, avatar_url )
        `)
        .eq('league_id', leagueId)
        .order('rank', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as unknown as LeaderboardEntry[];
    },
    enabled: !!leagueId,
  });
}

// ─── Mutations ───────────────────────────────────────────────────────────────

const COMPETITION_ID = 'a1000000-0000-0000-0000-000000000001';

export function useCreateLeague() {
  const queryClient = useQueryClient();
  const { user } = useSession();

  return useMutation({
    mutationFn: async ({ name, isPublic }: { name: string; isPublic: boolean }) => {
      if (!user) throw new Error('Not authenticated');

      // Generate a unique join code via DB function
      const { data: join_code, error: codeError } = await supabase
        .rpc('fn_generate_join_code');
      if (codeError) throw new Error(`Failed to generate join code: ${codeError.message}`);
      if (!join_code) throw new Error('Join code generation returned empty');

      // Insert the league; competition_id is always the WC2026 competition
      const { data: league, error: leagueError } = await (supabase as any)
        .from('leagues')
        .insert({
          name,
          owner_id: user.id,
          competition_id: COMPETITION_ID,
          join_code,
          is_public: isPublic,
        })
        .select()
        .single();
      if (leagueError) throw new Error(`Failed to create league: ${leagueError.message}`);

      const createdLeague = league as League;

      // Auto-join owner as first member
      const { error: joinError } = await (supabase as any)
        .from('league_members')
        .insert({ league_id: createdLeague.id, user_id: user.id });
      if (joinError) throw new Error(`Failed to join league: ${joinError.message}`);

      return createdLeague;
    },
    onSuccess: (league) => {
      // Pre-seed cache so league/[id] renders instantly without a loading flash
      queryClient.setQueryData(['league', league.id], league);
      queryClient.invalidateQueries({ queryKey: ['leagues', 'mine'] });
    },
  });
}

export function useJoinLeague() {
  const queryClient = useQueryClient();
  const { user } = useSession();

  return useMutation({
    mutationFn: async (leagueId: string) => {
      if (!user) throw new Error('Not authenticated');
      const { error } = await (supabase as any)
        .from('league_members')
        .insert({ league_id: leagueId, user_id: user.id });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leagues', 'mine'] });
    },
  });
}

export function useLeaveLeague() {
  const queryClient = useQueryClient();
  const { user } = useSession();

  return useMutation({
    mutationFn: async (leagueId: string) => {
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('league_members')
        .delete()
        .eq('league_id', leagueId)
        .eq('user_id', user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leagues', 'mine'] });
    },
  });
}
