import { useState } from 'react';
import { FlatList, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMyPredictions } from '@/hooks/usePredictions';
import { SkeletonPredictionCard } from '@/components/shared/SkeletonCard';
import { FlagImage } from '@/components/shared/FlagImage';
import { Colors, Radius, Shadow } from '@/lib/theme';
import type { PredictionWithMatch } from '@/hooks/usePredictions';
import type { PredictionStatus } from '@/types/models';

type Filter = 'all' | PredictionStatus;

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all',     label: 'All'     },
  { key: 'pending', label: 'Pending' },
  { key: 'locked',  label: 'Locked'  },
  { key: 'scored',  label: 'Scored'  },
];

function PredictionCard({ item, onPress }: { item: PredictionWithMatch; onPress: () => void }) {
  const m = item.match;
  const hasResult = m.status === 'finished' || m.status === 'live';
  const isScored = item.status === 'scored';
  const isLocked = item.status === 'locked';

  const statusColor = isScored ? Colors.success : isLocked ? Colors.warning : Colors.primary;
  const statusBg   = isScored ? Colors.successLight : isLocked ? Colors.warningLight : Colors.primaryLight;

  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]} onPress={onPress}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <Text style={styles.cardDate}>
          {new Date(m.scheduled_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          {' · '}
          {new Date(m.scheduled_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Teams + scores */}
      <View style={styles.matchRow}>
        {/* Home */}
        <View style={styles.teamBlock}>
          <FlagImage code={m.home_team.short_name} size={32} />
          <Text style={styles.teamCode}>{m.home_team.short_name}</Text>
        </View>

        {/* Scores */}
        <View style={styles.scoresBlock}>
          <View style={styles.scoreCol}>
            <Text style={styles.scoreLabel}>Your pick</Text>
            <Text style={styles.scoreValue}>
              {item.home_score ?? '?'} – {item.away_score ?? '?'}
            </Text>
          </View>
          {hasResult && (
            <>
              <View style={styles.scoreDivider} />
              <View style={styles.scoreCol}>
                <Text style={styles.scoreLabel}>Result</Text>
                <Text style={[styles.scoreValue, { color: Colors.primary }]}>
                  {m.home_score ?? '?'} – {m.away_score ?? '?'}
                </Text>
              </View>
            </>
          )}
        </View>

        {/* Away */}
        <View style={[styles.teamBlock, styles.teamRight]}>
          <FlagImage code={m.away_team.short_name} size={32} />
          <Text style={styles.teamCode}>{m.away_team.short_name}</Text>
        </View>
      </View>

      {/* Points breakdown */}
      {isScored && (
        <View style={styles.pointsRow}>
          <View style={[styles.pointsBadge, item.points_total > 0 ? styles.pointsBadgeGreen : styles.pointsBadgeGrey]}>
            <Ionicons
              name="star"
              size={12}
              color={item.points_total > 0 ? Colors.success : Colors.textMuted}
            />
            <Text style={[styles.pointsTotal, item.points_total > 0 ? { color: Colors.success } : { color: Colors.textMuted }]}>
              {item.points_total > 0 ? `+${item.points_total} pts` : '0 pts'}
            </Text>
          </View>
          {item.points_result > 0 && (
            <Text style={styles.breakdownItem}>Result +{item.points_result}</Text>
          )}
          {item.points_exact_score > 0 && (
            <Text style={styles.breakdownItem}>Exact +{item.points_exact_score}</Text>
          )}
          {item.points_goal_diff > 0 && (
            <Text style={styles.breakdownItem}>GD +{item.points_goal_diff}</Text>
          )}
        </View>
      )}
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

  const scoredCount = (predictions ?? []).filter((p) => p.status === 'scored').length;

  async function handleShareScore() {
    await Share.share({
      message: `I'm scoring ${totalPoints} pts across ${scoredCount} predictions on GoalGuess — FIFA World Cup 2026! 🏆 Can you beat me?`,
    });
  }

  return (
    <View style={styles.container}>
      {/* Summary banner */}
      <Pressable style={styles.banner} onPress={handleShareScore} accessibilityRole="button" accessibilityLabel={`Share my score: ${totalPoints} points`}>
        <View style={styles.bannerStat}>
          <Text style={styles.bannerValue}>{totalPoints}</Text>
          <Text style={styles.bannerLabel}>Total Points</Text>
        </View>
        <View style={styles.bannerDivider} />
        <View style={styles.bannerStat}>
          <Text style={styles.bannerValue}>{predictions?.length ?? 0}</Text>
          <Text style={styles.bannerLabel}>Predictions</Text>
        </View>
        <View style={styles.bannerDivider} />
        <View style={styles.bannerStat}>
          <Text style={styles.bannerValue}>{scoredCount}</Text>
          <Text style={styles.bannerLabel}>Scored</Text>
        </View>
        <Ionicons name="share-outline" size={18} color={Colors.primary} style={{ position: 'absolute', top: 10, right: 12 }} />
      </Pressable>

      {/* Filter pills */}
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

      {isLoading && (
        <View style={styles.list}>
          <SkeletonPredictionCard />
          <SkeletonPredictionCard />
          <SkeletonPredictionCard />
        </View>
      )}

      {!isLoading && (predictions?.length ?? 0) === 0 && (
        <View style={styles.empty}>
          <Ionicons name="bulb-outline" size={44} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>No predictions yet</Text>
          <Text style={styles.emptyText}>
            Go to Fixtures and tap a match to make your first prediction.
          </Text>
        </View>
      )}

      <FlatList
        data={isLoading ? [] : predictions}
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
  container: { flex: 1, backgroundColor: Colors.bg },

  banner: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    paddingVertical: 18,
  },
  bannerStat: { flex: 1, alignItems: 'center' },
  bannerValue: { fontSize: 26, fontWeight: '900', color: Colors.textInverse },
  bannerLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  bannerDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 4 },

  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pill: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingVertical: 7,
    alignItems: 'center',
    backgroundColor: Colors.card,
  },
  pillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pillText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  pillTextActive: { color: Colors.textInverse },

  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 10,
    ...Shadow.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardDate: { fontSize: 12, color: Colors.textMuted, fontWeight: '500' },
  statusBadge: { borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

  matchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  teamBlock: { alignItems: 'center', gap: 4, width: 52 },
  teamRight: { alignItems: 'center' },
  flag: { fontSize: 30 },
  teamCode: { fontSize: 12, fontWeight: '700', color: Colors.text },

  scoresBlock: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  scoreCol: { alignItems: 'center' },
  scoreLabel: { fontSize: 10, color: Colors.textMuted, marginBottom: 3 },
  scoreValue: { fontSize: 20, fontWeight: '900', color: Colors.text },
  scoreDivider: { width: 1, height: 32, backgroundColor: Colors.border },

  pointsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  pointsBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  pointsBadgeGreen: { backgroundColor: Colors.successLight },
  pointsBadgeGrey: { backgroundColor: Colors.borderLight },
  pointsTotal: { fontSize: 13, fontWeight: '800' },
  breakdownItem: { fontSize: 11, color: Colors.textMuted },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', lineHeight: 22 },
});
