import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { isMockMode } from '@/lib/mockData';

export function useMatchRealtime() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isMockMode) return;

    const channel = supabase
      .channel('match-score-updates')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'matches' },
        (payload) => {
          // Invalidate list queries
          queryClient.invalidateQueries({ queryKey: ['matches'] });
          // Invalidate the specific match detail
          if (payload.new && typeof payload.new === 'object' && 'id' in payload.new) {
            queryClient.invalidateQueries({ queryKey: ['match', payload.new.id] });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'group_standings' },
        (payload) => {
          if (payload.new && typeof payload.new === 'object' && 'group_id' in payload.new) {
            queryClient.invalidateQueries({ queryKey: ['standings', payload.new.group_id] });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
