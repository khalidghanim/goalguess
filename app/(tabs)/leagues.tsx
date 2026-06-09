import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMyLeagues } from '@/hooks/useLeagues';
import { LoadingState } from '@/components/shared/LoadingState';
import type { LeagueWithMeta } from '@/hooks/useLeagues';

function LeagueCard({ league, onPress }: { league: LeagueWithMeta; onPress: () => void }) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.cardTop}>
        <Text style={styles.leagueName} numberOfLines={1}>{league.name}</Text>
        {league.is_public && (
          <View style={styles.publicBadge}>
            <Text style={styles.publicText}>PUBLIC</Text>
          </View>
        )}
      </View>

      <View style={styles.cardStats}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{league.my_rank ?? '–'}</Text>
          <Text style={styles.statLabel}>Your rank</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{league.my_points}</Text>
          <Text style={styles.statLabel}>Your pts</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{league.member_count}</Text>
          <Text style={styles.statLabel}>Members</Text>
        </View>
      </View>

      <Text style={styles.codeHint}>Code: {league.join_code}</Text>
    </Pressable>
  );
}

export default function LeaguesScreen() {
  const router = useRouter();
  const { data: leagues, isLoading } = useMyLeagues();

  if (isLoading) return <LoadingState message="Loading leagues…" />;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Action buttons */}
      <View style={styles.actions}>
        <Pressable style={styles.actionBtn} onPress={() => router.push('/league/create')}>
          <Text style={styles.actionBtnText}>+ Create league</Text>
        </Pressable>
        <Pressable style={[styles.actionBtn, styles.actionBtnSecondary]} onPress={() => router.push('/league/join')}>
          <Text style={[styles.actionBtnText, styles.actionBtnSecondaryText]}>Enter code</Text>
        </Pressable>
      </View>

      {(leagues?.length ?? 0) === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No leagues yet</Text>
          <Text style={styles.emptyText}>
            Create a league and invite friends, or enter a join code to compete together.
          </Text>
        </View>
      ) : (
        <>
          {leagues!.map((league) => (
            <LeagueCard
              key={league.id}
              league={league}
              onPress={() => router.push(`/league/${league.id}`)}
            />
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  actionBtn: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  actionBtnSecondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#2563eb' },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  actionBtnSecondaryText: { color: '#2563eb' },
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  leagueName: { fontSize: 16, fontWeight: '700', flex: 1, marginRight: 8 },
  publicBadge: {
    borderWidth: 1,
    borderColor: '#38a169',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  publicText: { fontSize: 9, fontWeight: '700', color: '#38a169', letterSpacing: 0.4 },
  cardStats: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800', color: '#2563eb' },
  statLabel: { fontSize: 11, opacity: 0.5, marginTop: 2 },
  statDivider: { width: 1, height: 32, backgroundColor: '#e2e8f0' },
  codeHint: { fontSize: 11, opacity: 0.4, letterSpacing: 1 },
  empty: { paddingTop: 60, alignItems: 'center', paddingHorizontal: 20 },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  emptyText: { fontSize: 14, opacity: 0.55, textAlign: 'center', lineHeight: 22 },
});
