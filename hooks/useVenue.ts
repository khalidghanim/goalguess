import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { isMockMode, MOCK_VENUES, MOCK_MATCHES_WITH_RELATIONS } from '@/lib/mockData';
import type { Venue } from '@/types/models';
import type { MatchWithRelations } from '@/types/queries';

export function useVenue(id: string) {
  return useQuery<Venue>({
    queryKey: ['venue', id],
    queryFn: async () => {
      if (isMockMode) {
        const venue = MOCK_VENUES.find((v) => v.id === id);
        if (!venue) throw new Error('Venue not found');
        return venue;
      }
      const { data, error } = await supabase
        .from('venues')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });
}

export function useVenueMatches(venueId: string) {
  return useQuery<MatchWithRelations[]>({
    queryKey: ['venue-matches', venueId],
    queryFn: async () => {
      if (isMockMode) {
        return MOCK_MATCHES_WITH_RELATIONS.filter((m) => m.venue_id === venueId);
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
        .eq('venue_id', venueId)
        .order('scheduled_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as MatchWithRelations[];
    },
    enabled: !!venueId,
  });
}
