import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMatches } from '@/hooks/useMatches';
import { useGroups } from '@/hooks/useGroups';
import { LoadingState } from '@/components/shared/LoadingState';
import type { MatchWithRelations } from '@/types/queries';
import type { MatchRound } from '@/types/models';

type RoundFilter = 'all' | 'group' | 'knockout';

const KNOCKOUT_ROUNDS: MatchRound[] = [
  'round_of_32', 'round_of_16', 'quarter_final', 'semi_final', 'third_place', 'final',
];

function formatKickoff(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function StatusBadge({ status }: { status: string }) {
  const isLive = status === 'live';
  return (
    <View style={[styles.badge, isLive && styles.badgeLive]}>
      <Text style={[styles.badgeText, isLive && styles.badgeTextLive]}>
        {status === 'finished' ? 'FT' : status === 'live' ? 'LIVE' : status.toUpperCase()}
      </Text>
    </View>
  );
}

function MatchCard({ match, onPress }: { match: MatchWithRelations; onPress: () => void }) {
  const hasScore = match.status === 'finished' || match.status === 'live';
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardMeta}>
          {match.group?.name ?? match.round.replace(/_/g, ' ')} · {match.venue?.city ?? '—'}
        </Text>
        <StatusBadge status={match.status} />
      </View>
      <View style={styles.cardTeams}>
        <Text style={styles.teamName} numberOfLines={1}>{match.home_team.name}</Text>
        <Text style={styles.score}>
          {hasScore
            ? `${match.home_score ?? 0} – ${match.away_score ?? 0}`
            : formatKickoff(match.scheduled_at)}
        </Text>
        <Text style={[styles.teamName, styles.teamRight]} numberOfLines={1}>
          {match.away_team.name}
        </Text>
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
    round: roundFilter === 'group' ? 'group' :
           roundFilter === 'knockout' ? undefined : undefined,
    groupId: roundFilter === 'group' ? selectedGroupId : undefined,
  };

  // For knockout filter, we re-filter client-side after fetching
  const { data: matches, isLoading, error } = useMatches(
    roundFilter === 'group' ? matchFilters : undefined
  );

  const displayMatches = roundFilter === 'knockout'
    ? (matches ?? []).filter((m) => KNOCKOUT_ROUNDS.includes(m.round as MatchRound))
    : roundFilter === 'group'
    ? (matches ?? []).filter((m) => m.round === 'group')
    : matches ?? [];

  return (
    <View style={styles.container}>
      {/* Round filter pills */}
      <View style={styles.filterRow}>
        {(['all', 'group', 'knockout'] as RoundFilter[]).map((f) => (
          <Pressable
            key={f}
            style={[styles.pill, roundFilter === f && styles.pillActive]}
            onPress={() => { setRoundFilter(f); setSelectedGroupId(undefined); }}
          >
            <Text style={[styles.pillText, roundFilter === f && styles.pillTextActive]}>
              {f === 'all' ? 'All' : f === 'group' ? 'Group Stage' : 'Knockouts'}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Group picker (only when group stage selected) */}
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
            <Text style={[styles.groupPillText, !selectedGroupId && styles.groupPillTextActive]}>
              All
            </Text>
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

      {isLoading && <LoadingState message="Loading fixtures…" />}
      {error && <Text style={styles.errorText}>Failed to load fixtures.</Text>}

      {!isLoading && displayMatches.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No fixtures found.</Text>
        </View>
      )}

      <FlatList
        data={displayMatches}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <MatchCard
            match={item}
            onPress={() => router.push(`/match/${item.id}`)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pill: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e0',
    borderRadius: 20,
    paddingVertical: 7,
    alignItems: 'center',
  },
  pillActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  pillText: { fontSize: 13, fontWeight: '500' },
  pillTextActive: { color: '#fff' },
  groupPicker: { gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  groupPill: {
    borderWidth: 1,
    borderColor: '#cbd5e0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  groupPillActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  groupPillText: { fontSize: 13 },
  groupPillTextActive: { color: '#fff' },
  list: { paddingHorizontal: 16, paddingBottom: 20 },
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardMeta: { fontSize: 12, opacity: 0.55, textTransform: 'capitalize' },
  badge: {
    borderWidth: 1,
    borderColor: '#cbd5e0',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeLive: { backgroundColor: '#dc2626', borderColor: '#dc2626' },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  badgeTextLive: { color: '#fff' },
  cardTeams: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  teamName: { flex: 1, fontSize: 14, fontWeight: '600' },
  teamRight: { textAlign: 'right' },
  score: { fontSize: 16, fontWeight: '700', minWidth: 80, textAlign: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyText: { opacity: 0.5 },
  errorText: { textAlign: 'center', margin: 20, color: '#e53e3e' },
});
