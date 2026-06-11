import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMatches } from '@/hooks/useMatches';
import { useTournamentWinnerPrediction } from '@/hooks/useTournamentWinnerPrediction';
import { useAllTeams } from '@/hooks/useTeam';
import { FlagImage } from '@/components/shared/FlagImage';
import { Colors, Radius, Shadow } from '@/lib/theme';
import type { MatchWithRelations } from '@/types/queries';
import type { MatchRound } from '@/types/models';

const COMPETITION_ID = 'a1000000-0000-0000-0000-000000000001';

const ROUNDS: { key: MatchRound; label: string; slots: number }[] = [
  { key: 'round_of_32',   label: 'Round of 32',    slots: 16 },
  { key: 'round_of_16',   label: 'Round of 16',    slots: 8  },
  { key: 'quarter_final', label: 'Quarter Finals',  slots: 4  },
  { key: 'semi_final',    label: 'Semi Finals',     slots: 2  },
  { key: 'final',         label: 'Final',           slots: 1  },
];

function BracketSlot({ match }: { match: MatchWithRelations | undefined }) {
  if (!match) {
    return (
      <View style={styles.slot}>
        <View style={styles.slotRow}>
          <View style={styles.slotFlagPlaceholder} />
          <Text style={[styles.slotTeam, { color: Colors.textMuted }]} numberOfLines={1}>TBD</Text>
        </View>
        <View style={styles.slotDivider} />
        <View style={styles.slotRow}>
          <View style={styles.slotFlagPlaceholder} />
          <Text style={[styles.slotTeam, { color: Colors.textMuted }]} numberOfLines={1}>TBD</Text>
        </View>
      </View>
    );
  }

  const hasScore = match.status === 'finished' || match.status === 'live';
  const homeWon = hasScore && (match.home_score ?? 0) > (match.away_score ?? 0);
  const awayWon = hasScore && (match.away_score ?? 0) > (match.home_score ?? 0);

  return (
    <View style={[styles.slot, match.status === 'live' && styles.slotLive]}>
      <View style={styles.slotRow}>
        <FlagImage code={match.home_team.short_name} size={16} />
        <Text style={[styles.slotTeam, homeWon && styles.slotTeamWinner]} numberOfLines={1}>
          {match.home_team.short_name}
        </Text>
        {hasScore && (
          <Text style={[styles.slotScore, homeWon && styles.slotScoreWinner]}>
            {match.home_score ?? 0}
          </Text>
        )}
      </View>
      <View style={styles.slotDivider} />
      <View style={styles.slotRow}>
        <FlagImage code={match.away_team.short_name} size={16} />
        <Text style={[styles.slotTeam, awayWon && styles.slotTeamWinner]} numberOfLines={1}>
          {match.away_team.short_name}
        </Text>
        {hasScore && (
          <Text style={[styles.slotScore, awayWon && styles.slotScoreWinner]}>
            {match.away_score ?? 0}
          </Text>
        )}
      </View>
    </View>
  );
}

function RoundColumn({ label, slots, matches }: {
  label: string;
  slots: number;
  matches: MatchWithRelations[];
}) {
  return (
    <View style={styles.roundCol}>
      <Text style={styles.roundLabel}>{label}</Text>
      <View style={styles.roundSlots}>
        {Array.from({ length: slots }, (_, i) => (
          <BracketSlot key={i} match={matches[i]} />
        ))}
      </View>
    </View>
  );
}

export default function BracketScreen() {
  const router = useRouter();
  const { data: allMatches = [] } = useMatches();
  const { data: winnerPrediction } = useTournamentWinnerPrediction(COMPETITION_ID);
  const { data: teams } = useAllTeams();

  const matchesByRound = (round: MatchRound) =>
    allMatches.filter((m) => m.round === round);

  const hasKnockoutData = allMatches.some((m) =>
    ROUNDS.some((r) => r.key === m.round)
  );

  const pickedTeam = teams?.find((t) => t.id === winnerPrediction?.winner_team_id);

  return (
    <View style={styles.container}>
      {/* Tournament Winner prediction card */}
      <Pressable
        style={[styles.winnerCard, pickedTeam && styles.winnerCardPicked]}
        onPress={() => router.push('/tournament-winner')}
      >
        <View style={styles.winnerCardLeft}>
          <Ionicons name="trophy" size={20} color={pickedTeam ? Colors.accent : Colors.textMuted} />
          <View>
            <Text style={styles.winnerCardTitle}>Tournament Winner</Text>
            {pickedTeam ? (
              <View style={styles.winnerPickRow}>
                <FlagImage code={pickedTeam.short_name} size={18} />
                <Text style={styles.winnerPickName}>{pickedTeam.name}</Text>
              </View>
            ) : (
              <Text style={styles.winnerCardSub}>Tap to make your pick · 15 pts</Text>
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
      </Pressable>

      {!hasKnockoutData && (
        <View style={styles.notice}>
          <View style={styles.noticeIcon}>
            <Ionicons name="time-outline" size={22} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.noticeTitle}>Bracket Coming Soon</Text>
            <Text style={styles.noticeText}>
              Draws after the group stage. All 32 qualified teams enter the Round of 32.
            </Text>
          </View>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.bracket}>
          {ROUNDS.map((r) => (
            <RoundColumn
              key={r.key}
              label={r.label}
              slots={r.slots}
              matches={matchesByRound(r.key)}
            />
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },

  winnerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    margin: 16,
    marginBottom: 8,
    padding: 14,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  winnerCardPicked: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  winnerCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  winnerCardTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  winnerCardSub: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  winnerPickRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  winnerPickName: { fontSize: 13, fontWeight: '700', color: Colors.text },

  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    margin: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
  },
  noticeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeTitle: { fontSize: 14, fontWeight: '700', color: Colors.primary, marginBottom: 3 },
  noticeText: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  bracket: { flexDirection: 'row', gap: 12, padding: 16, alignItems: 'flex-start' },
  roundCol: { width: 136 },
  roundLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  roundSlots: { gap: 8 },
  slot: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    ...Shadow.sm,
  },
  slotLive: { borderColor: Colors.live, borderWidth: 1.5 },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  slotFlagPlaceholder: { width: 16, height: 16, borderRadius: 8, backgroundColor: Colors.borderLight },
  slotTeam: { fontSize: 11, fontWeight: '600', flex: 1, color: Colors.text },
  slotTeamWinner: { fontWeight: '800', color: Colors.primary },
  slotScore: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, minWidth: 14, textAlign: 'right' },
  slotScoreWinner: { color: Colors.primary, fontWeight: '900' },
  slotDivider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: 6 },
});
