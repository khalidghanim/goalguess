import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { hapticImpact, hapticNotify, Impact } from '@/lib/haptics';
import { useQueryClient } from '@tanstack/react-query';
import { useLeague, useLeaderboard, useLeaveLeague } from '@/hooks/useLeagues';
import { useSession } from '@/hooks/useSession';
import { supabase } from '@/lib/supabase';
import { LoadingState } from '@/components/shared/LoadingState';
import type { LeaderboardEntry } from '@/hooks/useLeagues';
import type { RealtimeChannel } from '@supabase/supabase-js';

function MedalText({ rank }: { rank: number | null }) {
  if (rank === 1) return <Text style={styles.medal}>🥇</Text>;
  if (rank === 2) return <Text style={styles.medal}>🥈</Text>;
  if (rank === 3) return <Text style={styles.medal}>🥉</Text>;
  return <Text style={styles.rankNum}>{rank ?? '–'}</Text>;
}

function LeaderboardRow({
  entry,
  isMe,
}: {
  entry: LeaderboardEntry;
  isMe: boolean;
}) {
  return (
    <View style={[styles.row, isMe && styles.rowMe]}>
      <View style={styles.rankCell}>
        <MedalText rank={entry.rank} />
      </View>
      <Text style={styles.displayName} numberOfLines={1}>
        {entry.profile?.display_name ?? 'Player'}
        {isMe ? ' (you)' : ''}
      </Text>
      <Text style={styles.points}>{entry.total_points} pts</Text>
    </View>
  );
}

export default function LeagueDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const channelRef = useRef<RealtimeChannel | null>(null);

  const { data: league, isLoading: loadingLeague } = useLeague(id);
  const { data: leaderboard, isLoading: loadingBoard } = useLeaderboard(id);
  const { mutateAsync: leave, isPending: leaving } = useLeaveLeague();

  // Realtime: invalidate leaderboard on league_members changes
  useEffect(() => {
    channelRef.current = supabase
      .channel(`leaderboard:${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'league_members', filter: `league_id=eq.${id}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ['leaderboard', id] });
          queryClient.invalidateQueries({ queryKey: ['leagues', 'mine'] });
        },
      )
      .subscribe();

    return () => {
      channelRef.current?.unsubscribe();
    };
  }, [id, queryClient]);

  const [codeCopied, setCodeCopied] = useState(false);

  async function handleShare() {
    if (!league) return;
    hapticImpact(Impact.Medium);
    await Share.share({
      message: `Join my GoalGuess league "${league.name}"!\n\nCode: ${league.join_code}\n\nDownload GoalGuess and enter the code to compete.`,
      url: `goalguess://league/join?code=${league.join_code}`,
    });
  }

  async function handleCopyCode() {
    if (!league) return;
    hapticImpact(Impact.Light);
    await Share.share({ message: league.join_code });
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  }

  function handleLeave() {
    if (!league) return;
    const isOwner = league.owner_id === user?.id;
    if (isOwner) {
      Alert.alert('Cannot leave', 'You own this league. Transfer ownership or delete it first.');
      return;
    }
    Alert.alert('Leave league', `Leave "${league.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          try {
            await leave(id);
            router.back();
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Failed to leave.');
          }
        },
      },
    ]);
  }

  if (loadingLeague || loadingBoard) return <LoadingState message="Loading league…" />;
  if (!league) return (
    <View style={styles.center}><Text style={styles.muted}>League not found.</Text></View>
  );

  const isOwner = league.owner_id === user?.id;
  const myEntry = leaderboard?.find((e) => e.user_id === user?.id);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.leagueName}>{league.name}</Text>
          <Text style={styles.memberCount}>{leaderboard?.length ?? 0} members</Text>
        </View>
        <Pressable style={styles.shareBtn} onPress={handleShare}>
          <Text style={styles.shareBtnText}>Share</Text>
        </Pressable>
      </View>

      {/* Join code */}
      <Pressable style={styles.codeCard} onPress={handleCopyCode} accessibilityRole="button" accessibilityLabel={`Join code ${league.join_code}. Tap to copy.`}>
        <Text style={styles.codeLabel}>Join code</Text>
        <Text style={styles.code}>{league.join_code}</Text>
        <Text style={styles.codeHint}>{codeCopied ? '✓ Copied!' : 'Tap to copy · share with friends'}</Text>
      </Pressable>

      {/* Your position */}
      {myEntry && (
        <View style={styles.myCard}>
          <View style={styles.myStatBlock}>
            <Text style={styles.myStatValue}>{myEntry.rank ?? '–'}</Text>
            <Text style={styles.myStatLabel}>Rank</Text>
          </View>
          <View style={styles.myStatDivider} />
          <View style={styles.myStatBlock}>
            <Text style={styles.myStatValue}>{myEntry.total_points}</Text>
            <Text style={styles.myStatLabel}>Points</Text>
          </View>
          <View style={styles.myStatDivider} />
          <View style={styles.myStatBlock}>
            <Text style={styles.myStatValue}>{leaderboard?.length ?? 0}</Text>
            <Text style={styles.myStatLabel}>vs</Text>
          </View>
        </View>
      )}

      {/* Leaderboard */}
      <View style={styles.tableHeader}>
        <Text style={[styles.tableHeaderCell, { width: 36 }]}>#</Text>
        <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Player</Text>
        <Text style={[styles.tableHeaderCell, { width: 64, textAlign: 'right' }]}>Pts</Text>
      </View>

      <FlatList
        data={leaderboard}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => (
          <LeaderboardRow entry={item} isMe={item.user_id === user?.id} />
        )}
        ListEmptyComponent={
          <View style={styles.emptyBoard}>
            <Text style={styles.muted}>No members yet.</Text>
          </View>
        }
      />

      {/* Leave button */}
      {!isOwner && (
        <Pressable style={styles.leaveBtn} onPress={handleLeave} disabled={leaving}>
          <Text style={styles.leaveBtnText}>{leaving ? 'Leaving…' : 'Leave league'}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  muted: { opacity: 0.45 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  leagueName: { fontSize: 18, fontWeight: '800' },
  memberCount: { fontSize: 12, opacity: 0.5, marginTop: 2 },
  shareBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  shareBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  codeCard: {
    margin: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  codeLabel: { fontSize: 11, opacity: 0.5, marginBottom: 4 },
  code: { fontSize: 28, fontWeight: '900', letterSpacing: 6, color: '#2563eb' },
  codeHint: { fontSize: 11, opacity: 0.45, marginTop: 4 },
  myCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#dbeafe',
    backgroundColor: '#eff6ff',
    borderRadius: 10,
    padding: 14,
  },
  myStatBlock: { flex: 1, alignItems: 'center' },
  myStatValue: { fontSize: 22, fontWeight: '800', color: '#2563eb' },
  myStatLabel: { fontSize: 11, opacity: 0.6, marginTop: 2 },
  myStatDivider: { width: 1, backgroundColor: '#bfdbfe', marginHorizontal: 4 },
  tableHeader: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tableHeaderCell: { fontSize: 11, fontWeight: '700', opacity: 0.45, textTransform: 'uppercase' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  rowMe: { backgroundColor: '#f0f9ff' },
  rankCell: { width: 36, alignItems: 'center' },
  medal: { fontSize: 18 },
  rankNum: { fontSize: 15, fontWeight: '700', opacity: 0.6 },
  displayName: { flex: 1, fontSize: 15, fontWeight: '500' },
  points: { width: 64, textAlign: 'right', fontSize: 15, fontWeight: '700', color: '#2563eb' },
  emptyBoard: { padding: 32, alignItems: 'center' },
  leaveBtn: {
    margin: 16,
    borderWidth: 1,
    borderColor: '#e53e3e',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  leaveBtnText: { color: '#e53e3e', fontWeight: '600', fontSize: 15 },
});
