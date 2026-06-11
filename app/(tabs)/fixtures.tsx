import { useState } from 'react';
import { Animated, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMatches } from '@/hooks/useMatches';
import { useGroups } from '@/hooks/useGroups';
import { LoadingState } from '@/components/shared/LoadingState';
import { SkeletonMatchCard } from '@/components/shared/SkeletonCard';
import { FlagImage } from '@/components/shared/FlagImage';
import { Colors, Radius, Shadow } from '@/lib/theme';
import type { MatchWithRelations } from '@/types/queries';
import type { MatchRound } from '@/types/models';

type RoundFilter = 'all' | 'group' | 'knockout';

const KNOCKOUT_ROUNDS: MatchRound[] = [
  'round_of_32', 'round_of_16', 'quarter_final', 'semi_final', 'third_place', 'final',
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function LiveDot() {
  return (
    <View style={styles.liveBadge}>
      <View style={styles.liveDot} />
      <Text style={styles.liveText}>LIVE</Text>
    </View>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'live') return <LiveDot />;
  if (status === 'finished') {
    return (
      <View style={styles.ftBadge}>
        <Text style={styles.ftText}>FT</Text>
      </View>
    );
  }
  return null;
}

function MatchCard({ match, onPress }: { match: MatchWithRelations; onPress: () => void }) {
  const hasScore = match.status === 'finished' || match.status === 'live';
  const scoreText = hasScore
    ? `${match.home_score ?? 0}–${match.away_score ?? 0}`
    : new Date(match.scheduled_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const a11yLabel = `${match.home_team.short_name} vs ${match.away_team.short_name}, ${scoreText}, ${match.status}`;
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
    >
      <View style={styles.cardTop}>
        <Text style={styles.cardMeta}>
          {match.group?.name ?? match.round.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
          {'  ·  '}{match.venue?.city ?? '—'}
        </Text>
        <StatusBadge status={match.status} />
      </View>

      <View style={styles.teamsRow}>
        {/* Home */}
        <View style={styles.teamSide}>
          <FlagImage code={match.home_team.short_name} size={36} />
          <Text style={styles.teamCode}>{match.home_team.short_name}</Text>
        </View>

        {/* Score / time */}
        <View style={styles.scoreCenter}>
          {hasScore ? (
            <Text style={styles.score}>
              {match.home_score ?? 0}  –  {match.away_score ?? 0}
            </Text>
          ) : (
            <>
              <Text style={styles.kickoffDate}>{formatDate(match.scheduled_at)}</Text>
              <Text style={styles.kickoffTime}>{formatTime(match.scheduled_at)}</Text>
            </>
          )}
        </View>

        {/* Away */}
        <View style={[styles.teamSide, styles.teamRight]}>
          <FlagImage code={match.away_team.short_name} size={36} />
          <Text style={styles.teamCode}>{match.away_team.short_name}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function FixturesScreen() {
  const router = useRouter();
  const [roundFilter, setRoundFilter] = useState<RoundFilter>('all');
  const [selectedGroupId, setSelectedGroupId] = useState<string | undefined>();

  const { data: groups } = useGroups();
  const matchFilters = {
    round: roundFilter === 'group' ? 'group' : undefined,
    groupId: roundFilter === 'group' ? selectedGroupId : undefined,
  };
  const { data: matches, isLoading, error } = useMatches(
    roundFilter === 'group' ? matchFilters : undefined
  );

  const displayMatches = roundFilter === 'knockout'
    ? (matches ?? []).filter((m) => KNOCKOUT_ROUNDS.includes(m.round as MatchRound))
    : roundFilter === 'group'
    ? (matches ?? []).filter((m) => m.round === 'group')
    : matches ?? [];

  const FILTERS: { key: RoundFilter; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
    { key: 'all',      label: 'All',          icon: 'list' },
    { key: 'group',    label: 'Group Stage',   icon: 'grid-outline' },
    { key: 'knockout', label: 'Knockouts',     icon: 'git-branch-outline' },
  ];

  return (
    <View style={styles.container}>
      {/* Filter pills */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            style={[styles.pill, roundFilter === f.key && styles.pillActive]}
            onPress={() => { setRoundFilter(f.key); setSelectedGroupId(undefined); }}
            accessibilityRole="tab"
            accessibilityLabel={f.label}
            accessibilityState={{ selected: roundFilter === f.key }}
          >
            <Ionicons
              name={f.icon}
              size={13}
              color={roundFilter === f.key ? Colors.textInverse : Colors.textSecondary}
            />
            <Text style={[styles.pillText, roundFilter === f.key && styles.pillTextActive]}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Group picker */}
      {roundFilter === 'group' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.groupPicker}
        >
          <Pressable
            style={[styles.groupPill, !selectedGroupId && styles.groupPillActive]}
            onPress={() => setSelectedGroupId(undefined)}
          >
            <Text style={[styles.groupPillText, !selectedGroupId && styles.groupPillTextActive]}>All</Text>
          </Pressable>
          {(groups ?? []).map((g) => (
            <Pressable
              key={g.id}
              style={[styles.groupPill, selectedGroupId === g.id && styles.groupPillActive]}
              onPress={() => setSelectedGroupId(g.id)}
            >
              <Text style={[styles.groupPillText, selectedGroupId === g.id && styles.groupPillTextActive]}>
                {g.name.replace('Group ', '')}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {isLoading && (
        <View style={{ paddingHorizontal: 16 }}>
          {[1,2,3,4,5].map((k) => <SkeletonMatchCard key={k} />)}
        </View>
      )}
      {error && <Text style={styles.errorText}>Failed to load fixtures.</Text>}

      {!isLoading && displayMatches.length === 0 && (
        <View style={styles.empty}>
          <Ionicons name="calendar-outline" size={40} color={Colors.textMuted} />
          <Text style={styles.emptyText}>No fixtures found.</Text>
        </View>
      )}

      <FlatList
        data={displayMatches}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <MatchCard match={item} onPress={() => router.push(`/match/${item.id}`)} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingVertical: 8,
    backgroundColor: Colors.card,
  },
  pillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pillText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  pillTextActive: { color: Colors.textInverse },

  groupPicker: { gap: 8, paddingHorizontal: 16, paddingBottom: 10 },
  groupPill: {
    minWidth: 48,
    height: 40,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupPillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  groupPillText: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary },
  groupPillTextActive: { color: Colors.textInverse },

  list: { paddingHorizontal: 16, paddingBottom: 24 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 10,
    ...Shadow.sm,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardMeta: { fontSize: 11, color: Colors.textMuted, fontWeight: '500', textTransform: 'capitalize' },

  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.liveLight,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.live },
  liveText: { fontSize: 10, fontWeight: '800', color: Colors.live, letterSpacing: 0.5 },
  ftBadge: {
    backgroundColor: Colors.borderLight,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ftText: { fontSize: 10, fontWeight: '700', color: Colors.textSecondary },

  teamsRow: { flexDirection: 'row', alignItems: 'center' },
  teamSide: { flex: 1, alignItems: 'center', gap: 4 },
  teamRight: { alignItems: 'center' },
  flag: { fontSize: 36 },
  teamCode: { fontSize: 13, fontWeight: '700', color: Colors.text },

  scoreCenter: { flex: 1, alignItems: 'center' },
  score: { fontSize: 22, fontWeight: '900', color: Colors.text, letterSpacing: 1 },
  kickoffDate: { fontSize: 13, fontWeight: '700', color: Colors.text },
  kickoffTime: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 12 },
  emptyText: { fontSize: 15, color: Colors.textMuted },
  errorText: { textAlign: 'center', margin: 20, color: Colors.live },
});
