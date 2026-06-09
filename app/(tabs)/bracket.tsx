import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMatches } from '@/hooks/useMatches';
import type { MatchWithRelations } from '@/types/queries';
import type { MatchRound } from '@/types/models';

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
        <Text style={styles.slotTeam} numberOfLines={1}>TBD</Text>
        <View style={styles.slotDivider} />
        <Text style={styles.slotTeam} numberOfLines={1}>TBD</Text>
      </View>
    );
  }

  const hasScore = match.status === 'finished' || match.status === 'live';
  return (
    <View style={styles.slot}>
      <View style={styles.slotRow}>
        <Text style={styles.slotTeam} numberOfLines={1}>{match.home_team.short_name}</Text>
        {hasScore && <Text style={styles.slotScore}>{match.home_score ?? 0}</Text>}
      </View>
      <View style={styles.slotDivider} />
      <View style={styles.slotRow}>
        <Text style={styles.slotTeam} numberOfLines={1}>{match.away_team.short_name}</Text>
        {hasScore && <Text style={styles.slotScore}>{match.away_score ?? 0}</Text>}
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
  const { data: allMatches = [] } = useMatches();

  const matchesByRound = (round: MatchRound) =>
    allMatches.filter((m) => m.round === round);

  const hasKnockoutData = allMatches.some((m) =>
    ROUNDS.some((r) => r.key === m.round)
  );

  return (
    <View style={styles.container}>
      {!hasKnockoutData && (
        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Bracket Pending</Text>
          <Text style={styles.noticeText}>
            The knockout bracket will be set after the group stage concludes.
            All 32 qualified teams will be drawn into the Round of 32.
          </Text>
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
  container: { flex: 1 },
  notice: {
    margin: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    backgroundColor: '#f7fafc',
  },
  noticeTitle: { fontSize: 15, fontWeight: '600', marginBottom: 4 },
  noticeText: { fontSize: 13, opacity: 0.65, lineHeight: 20 },
  bracket: { flexDirection: 'row', gap: 12, padding: 16, alignItems: 'flex-start' },
  roundCol: { width: 130 },
  roundLabel: { fontSize: 11, fontWeight: '700', opacity: 0.55, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  roundSlots: { gap: 8 },
  slot: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 8,
  },
  slotRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  slotTeam: { fontSize: 12, fontWeight: '500', flex: 1 },
  slotScore: { fontSize: 12, fontWeight: '700', marginLeft: 4 },
  slotDivider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 6 },
});
