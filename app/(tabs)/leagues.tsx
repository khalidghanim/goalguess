import { useState, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMyLeagues } from '@/hooks/useLeagues';
import { SkeletonLeagueCard } from '@/components/shared/SkeletonCard';
import { Colors, Radius, Shadow } from '@/lib/theme';
import type { LeagueWithMeta } from '@/hooks/useLeagues';

function LeagueCard({ league, onPress }: { league: LeagueWithMeta; onPress: () => void }) {
  const rankStr = league.my_rank != null ? `#${league.my_rank}` : '–';
  return (
    <Pressable style={({ pressed }) => [styles.card, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]} onPress={onPress}>
      <View style={styles.cardTop}>
        <View style={styles.trophyCircle}>
          <Ionicons name="trophy" size={20} color={Colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.leagueName} numberOfLines={1}>{league.name}</Text>
          <Text style={styles.leagueSub}>
            {league.member_count} {league.member_count === 1 ? 'member' : 'members'}
            {league.is_public ? '  ·  Public' : '  ·  Private'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statVal}>{rankStr}</Text>
          <Text style={styles.statLabel}>Rank</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statVal}>{league.my_points}</Text>
          <Text style={styles.statLabel}>Points</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statVal}>{league.member_count}</Text>
          <Text style={styles.statLabel}>Members</Text>
        </View>
      </View>

      <View style={styles.codeRow}>
        <Ionicons name="key-outline" size={12} color={Colors.textMuted} />
        <Text style={styles.code}>{league.join_code}</Text>
      </View>
    </Pressable>
  );
}

export default function LeaguesScreen() {
  const router = useRouter();
  const { data: leagues, isLoading } = useMyLeagues();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!leagues) return [];
    const q = search.trim().toLowerCase();
    if (!q) return leagues;
    return leagues.filter((l) => l.name.toLowerCase().includes(q));
  }, [leagues, search]);

  if (isLoading) return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      {[1,2,3].map((k) => <SkeletonLeagueCard key={k} />)}
    </ScrollView>
  );

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Action buttons */}
      <View style={styles.actions}>
        <Pressable style={styles.createBtn} onPress={() => router.push('/league/create')}>
          <Ionicons name="add-circle-outline" size={18} color={Colors.textInverse} />
          <Text style={styles.createBtnText}>Create League</Text>
        </Pressable>
        <Pressable style={styles.joinBtn} onPress={() => router.push('/league/join')}>
          <Ionicons name="enter-outline" size={18} color={Colors.primary} />
          <Text style={styles.joinBtnText}>Enter Code</Text>
        </Pressable>
      </View>

      {/* Search */}
      {(leagues?.length ?? 0) > 0 && (
        <View style={styles.searchRow}>
          <Ionicons name="search" size={16} color={Colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search leagues…"
            placeholderTextColor={Colors.textMuted}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
      )}

      {(leagues?.length ?? 0) === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="trophy-outline" size={40} color={Colors.textMuted} />
          </View>
          <Text style={styles.emptyTitle}>No leagues yet</Text>
          <Text style={styles.emptyText}>
            Create a league and invite friends, or enter a join code to compete together.
          </Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No results</Text>
          <Text style={styles.emptyText}>No leagues match "{search}"</Text>
        </View>
      ) : (
        filtered.map((league) => (
          <LeagueCard
            key={league.id}
            league={league}
            onPress={() => router.push(`/league/${league.id}`)}
          />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.bg },
  container: { padding: 16, paddingBottom: 32 },

  actions: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  createBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 13,
  },
  createBtnText: { color: Colors.textInverse, fontWeight: '700', fontSize: 14 },
  joinBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    ...Shadow.sm,
  },
  joinBtnText: { color: Colors.primary, fontWeight: '700', fontSize: 14 },

  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    marginBottom: 16,
    height: 44,
    ...Shadow.sm,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    height: 44,
  },

  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: 16,
    marginBottom: 12,
    ...Shadow.sm,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  trophyCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leagueName: { fontSize: 16, fontWeight: '700', color: Colors.text },
  leagueSub: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },

  statsRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.bg, borderRadius: Radius.sm, padding: 12, marginBottom: 12 },
  stat: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 20, fontWeight: '800', color: Colors.primary },
  statLabel: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  statDivider: { width: 1, height: 28, backgroundColor: Colors.border },

  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  code: { fontSize: 12, color: Colors.textMuted, letterSpacing: 1.5, fontWeight: '600' },

  empty: { paddingTop: 48, alignItems: 'center', paddingHorizontal: 24, gap: 12 },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  emptyText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', lineHeight: 22 },
});
