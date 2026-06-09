import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export interface SyncLog {
  id: string;
  source: string;
  entity_type: string;
  status: 'success' | 'partial' | 'failed';
  records_synced: number;
  error_message: string | null;
  created_at: string;
}

export function useSyncLogs(limit = 50) {
  return useQuery<SyncLog[]>({
    queryKey: ['sync_logs', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sync_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as unknown as SyncLog[];
    },
    refetchInterval: 15_000, // poll every 15s in admin panel
  });
}

type SyncJob = 'sync-matches' | 'sync-results' | 'sync-standings' | 'sync-live' | 'lock-predictions' | 'calculate-points';

export function useTriggerSync() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ job, payload }: { job: SyncJob; payload?: Record<string, unknown> }) => {
      const { data, error } = await supabase.functions.invoke(job, {
        body: payload ?? {},
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sync_logs'] });
    },
  });
}
