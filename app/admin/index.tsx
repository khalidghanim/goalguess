import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSession } from '@/hooks/useSession';
import { useSyncLogs, useTriggerSync } from '@/hooks/useSyncLogs';
import type { SyncLog } from '@/hooks/useSyncLogs';

const ADMIN_EMAIL = process.env.EXPO_PUBLIC_ADMIN_EMAIL ?? '';

const SYNC_JOBS = [
  { key: 'sync-matches',    label: 'Sync Fixtures',   color: '#2563eb' },
  { key: 'sync-results',    label: 'Sync Results',    color: '#059669' },
  { key: 'sync-standings',  label: 'Sync Standings',  color: '#7c3aed' },
  { key: 'sync-live',       label: 'Sync Live',       color: '#dc2626' },
  { key: 'lock-predictions',label: 'Lock Predictions',color: '#d97706' },
] as const;

function StatusDot({ status }: { status: SyncLog['status'] }) {
  const color = status === 'success' ? '#22c55e' : status === 'partial' ? '#f59e0b' : '#ef4444';
  return <View style={[styles.dot, { backgroundColor: color }]} />;
}

function LogRow({ log }: { log: SyncLog }) {
  return (
    <View style={styles.logRow}>
      <StatusDot status={log.status} />
      <View style={{ flex: 1 }}>
        <Text style={styles.logSource}>{log.source}</Text>
        {log.error_message && (
          <Text style={styles.logError} numberOfLines={2}>{log.error_message}</Text>
        )}
      </View>
      <View style={styles.logRight}>
        <Text style={styles.logRecords}>{log.records_synced} records</Text>
        <Text style={styles.logTime}>
          {new Date(log.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </Text>
      </View>
    </View>
  );
}

export default function AdminScreen() {
  const { user } = useSession();
  const { data: logs, isLoading, refetch, isRefetching } = useSyncLogs(100);
  const { mutateAsync: trigger } = useTriggerSync();
  const [firing, setFiring] = useState<string | null>(null);

  // Guard: only ADMIN_EMAIL users
  if (!user || (ADMIN_EMAIL && user.email !== ADMIN_EMAIL)) {
    return (
      <View style={styles.center}>
        <Text style={styles.forbidden}>Admin access only.</Text>
      </View>
    );
  }

  async function handleTrigger(job: string) {
    setFiring(job);
    try {
      const result = await trigger({ job: job as Parameters<typeof trigger>[0]['job'] });
      Alert.alert('Triggered', JSON.stringify(result, null, 2).slice(0, 300));
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : String(err));
    } finally {
      setFiring(null);
    }
  }

  // Summary stats
  const last24h = (logs ?? []).filter((l) => Date.now() - new Date(l.created_at).getTime() < 86_400_000);
  const failures = last24h.filter((l) => l.status === 'failed').length;
  const totalRecords = last24h.reduce((s, l) => s + l.records_synced, 0);

  return (
    <View style={styles.container}>
      {/* Stats bar */}
      <View style={styles.statsBar}>
        <View style={styles.stat}>
          <Text style={styles.statVal}>{last24h.length}</Text>
          <Text style={styles.statLabel}>Runs (24h)</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statVal, failures > 0 && { color: '#ef4444' }]}>{failures}</Text>
          <Text style={styles.statLabel}>Failures</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statVal}>{totalRecords}</Text>
          <Text style={styles.statLabel}>Records synced</Text>
        </View>
      </View>

      {/* Manual triggers */}
      <Text style={styles.sectionTitle}>Manual triggers</Text>
      <View style={styles.triggerGrid}>
        {SYNC_JOBS.map((job) => (
          <Pressable
            key={job.key}
            style={[styles.triggerBtn, { borderColor: job.color }]}
            onPress={() => handleTrigger(job.key)}
            disabled={!!firing}
          >
            {firing === job.key
              ? <ActivityIndicator size="small" color={job.color} />
              : <Text style={[styles.triggerBtnText, { color: job.color }]}>{job.label}</Text>}
          </Pressable>
        ))}
      </View>

      {/* Sync logs */}
      <Text style={styles.sectionTitle}>Sync logs</Text>
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(l) => l.id}
          renderItem={({ item }) => <LogRow log={item} />}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
          ListEmptyComponent={
            <Text style={[styles.logEmpty]}>No sync logs yet.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  forbidden: { opacity: 0.45, fontSize: 16 },
  statsBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  stat: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11, opacity: 0.5, marginTop: 2 },
  sectionTitle: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8, fontSize: 12, fontWeight: '700', opacity: 0.45, textTransform: 'uppercase', letterSpacing: 0.5 },
  triggerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, marginBottom: 4 },
  triggerBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 100,
    alignItems: 'center',
    minHeight: 36,
    justifyContent: 'center',
  },
  triggerBtnText: { fontSize: 12, fontWeight: '600' },
  logRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 10,
  },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  logSource: { fontSize: 13, fontWeight: '600' },
  logError: { fontSize: 11, opacity: 0.55, marginTop: 2, color: '#ef4444' },
  logRight: { alignItems: 'flex-end' },
  logRecords: { fontSize: 12, fontWeight: '600', opacity: 0.7 },
  logTime: { fontSize: 10, opacity: 0.4, marginTop: 2 },
  logEmpty: { textAlign: 'center', opacity: 0.4, marginTop: 24, fontSize: 14 },
});
