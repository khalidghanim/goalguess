import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMyPredictions } from '@/hooks/usePredictions';
import { LoadingState } from '@/components/shared/LoadingState';
import type { PredictionWithMatch } from '@/hooks/usePredictions';
import type { PredictionStatus } from '@/types/models';

type Filter = 'all' | PredictionStatus;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all',     label: 'All'     },
  { key: 'pending', label: 'Pending' },
  { key: 'locked',  label: 'Locked'  },
  { key: 'scored',  label: 'Scored'  },
];

function PointsBadge({ pts }: { pts: number }) {
  return (
    <View style={[styles.ptsBadge, pts > 0 ? styles.ptsBadgeGreen : styles.ptsBadgeGrey]}>
      <Text style={[styles.ptsText, pts > 0 ? styles.ptsTextGreen : styles.ptsTextGrey]}>
        {pts > 0 ? `+${pts}` : '–'} pts
      </Text>
    </View>
  );
}

function PredictionCard({ item, onPress }: { item: PredictionWithMatch; onPress: () => void }) {
  const m = item.match;
  const hasActual = m.status === 'finished' || m.status === 'live';

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.cardTop}>
        <Text style={styles.teams} numberOfLines={1}>
          {m.home_team.short_name} vs {m.away_team.short_name}
        </Text>
        <View style={[styles.statusBadge, item.status === 'scored' && styles.statusScored, item.status === 'locked' && styles.statusLocked]}>
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.scoresRow}>
        <View style={styles.scoreBlock}>
          <Text style={styles.scoreBlockLabel}>Your pick</Text>
          <Text style={styles.scoreValue}>
            {item.home_score ?? '?'} – {item.away_score ?? '?'}
          </Text>
        </View>

        {hasActual && (
          <>
            <Text style={styles.scoreSep}>·</Text>
            <View style={styles.scoreBlock}>
              <Text style={styles.scoreBlockLabel}>Result</Text>
              <Text style={styles.scoreValue}>
                {m.home_score ?? '?'} – {m.away_score ?? '?'}
              </Text>
            </View>
          </>
        )}

        {item.status === 'scored' && (
          <PointsBadge pts={item.points_total} />
        )}
      </View>

      {item.status === 'scored' && item.points_total > 0 && (
        <View style={styles.breakdown}>
          {item.points_result > 0 && (
            <Text style={styles.breakdownItem}>Result +{item.points_result}</Text>
          )}
          {item.points_exact_score > 0 && (
            <Text style={styles.breakdownItem}>Exact +{item.points_exact_score}</Text>
          )}
          {item.points_goal_diff > 0 && (
            <Text style={styles.breakdownItem}>Goal diff +{item.points_goal_diff}</Text>
          )}
        </View>
      )}

      <Text style={styles.date}>
        {new Date(m.scheduled_at).toLocaleDateString(undefined, {
          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
        })}
      </Text>
    </Pressable>
  );
}

export default function PredictionsScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');
  const { data: predictions, isLoading } = useMyPredictions(filter === 'all' ? undefined : filter);

  const totalPoints = (predictions ?? [])
    .filter((p) => p.status === 'scored')
    .reduce((sum, p) => sum + p.points_total, 0);

  return (
    <View style={styles.container}>
      {/* Summary bar */}
      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Total points</Text>
        <Text style={styles.summaryPoints}>{totalPoints}</Text>
      </View>

      {/* Status filter */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            style={[styles.pill, filter === f.key && styles.pillActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.pillText, filter === f.key && styles.pillTextActive]}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading && <LoadingState message="Loading predictions…" />}

      {!isLoading && (predictions?.length ?? 0) === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No predictions yet</Text>
          <Text style={styles.emptyText}>
            Go to Fixtures and tap a match to make your first prediction.
          </Text>
        </View>
      )}

      <FlatList
        data={predictions}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <PredictionCard
            item={item}
            onPress={() => router.push(`/predict/${item.match_id}`)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  summaryLabel: { fontSize: 14, opacity: 0.6 },
  summaryPoints: { fontSize: 24, fontWeight: '800', color: '#2563eb' },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  pill: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e0',
    borderRadius: 20,
    paddingVertical: 6,
    alignItems: 'center',
  },
  pillActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  pillText: { fontSize: 12, fontWeight: '500' },
  pillTextActive: { color: '#fff' },
  list: { paddingHorizontal: 16, paddingBottom: 20 },
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  teams: { fontSize: 15, fontWeight: '600', flex: 1, marginRight: 8 },
  statusBadge: {
    borderWidth: 1,
    borderColor: '#cbd5e0',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  statusScored: { borderColor: '#38a169', backgroundColor: '#f0fff4' },
  statusLocked: { borderColor: '#d69e2e', backgroundColor: '#fffff0' },
  statusText: { fontSize: 9, fontWeight: '700', letterSpacing: 0.4 },
  scoresRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 8 },
  scoreBlock: {},
  scoreBlockLabel: { fontSize: 10, opacity: 0.5, marginBottom: 2 },
  scoreValue: { fontSize: 18, fontWeight: '700' },
  scoreSep: { fontSize: 18, opacity: 0.3 },
  ptsBadge: {
    marginLeft: 'auto',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  ptsBadgeGreen: { borderColor: '#38a169', backgroundColor: '#f0fff4' },
  ptsBadgeGrey: { borderColor: '#cbd5e0' },
  ptsText: { fontSize: 13, fontWeight: '700' },
  ptsTextGreen: { color: '#38a169' },
  ptsTextGrey: { opacity: 0.4 },
  breakdown: { flexDirection: 'row', gap: 12, marginBottom: 6 },
  breakdownItem: { fontSize: 11, opacity: 0.55 },
  date: { fontSize: 11, opacity: 0.45, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyTitle: { fontSize: 17, fontWeight: '600', marginBottom: 8 },
  emptyText: { fontSize: 14, opacity: 0.55, textAlign: 'center', lineHeight: 22 },
});
