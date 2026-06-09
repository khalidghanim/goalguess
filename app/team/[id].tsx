import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTeam, useTeamMatches } from '@/hooks/useTeam';
import { useGroupStandings } from '@/hooks/useGroups';
import { LoadingState } from '@/components/shared/LoadingState';

export default function TeamDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { data: team, isLoading } = useTeam(id);
  const { data: matches } = useTeamMatches(id);
  const { data: standings } = useGroupStandings(team?.group_id ?? '');

  const standing = standings?.find((s) => s.team_id === id);

  if (isLoading) return <LoadingState message="Loading team…" />;
  if (!team) return (
    <View style={styles.center}><Text style={styles.muted}>Team not found.</Text></View>
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.teamName}>{team.name}</Text>
        <Text style={styles.shortName}>{team.short_name}</Text>
        {team.group && (
          <View style={styles.groupBadge}>
            <Text style={styles.groupBadgeText}>{team.group.name}</Text>
          </View>
        )}
      </View>

      {/* Standings row */}
      {standing && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Group Standing</Text>
          <View style={styles.standingRow}>
            <StatItem label="Pos"  value={String(standing.position ?? '–')} />
            <StatItem label="Pld"  value={String(standing.played)} />
            <StatItem label="W"    value={String(standing.won)} />
            <StatItem label="D"    value={String(standing.drawn)} />
            <StatItem label="L"    value={String(standing.lost)} />
            <StatItem label="GD"   value={standing.goal_difference > 0 ? `+${standing.goal_difference}` : String(standing.goal_difference)} />
            <StatItem label="Pts"  value={String(standing.points)} bold />
          </View>
        </View>
      )}

      {/* Matches */}
      {(matches?.length ?? 0) > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fixtures</Text>
          {matches!.map((m) => {
            const isHome = m.home_team_id === id;
            const opponent = isHome ? m.away_team : m.home_team;
            const hasScore = m.status === 'finished' || m.status === 'live';
            return (
              <Pressable
                key={m.id}
                style={styles.matchRow}
                onPress={() => router.push(`/match/${m.id}`)}
              >
                <Text style={styles.matchDate}>
                  {new Date(m.scheduled_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </Text>
                <Text style={styles.matchVs}>
                  {isHome ? 'vs' : '@'} {opponent.name}
                </Text>
                <Text style={styles.matchScore}>
                  {hasScore
                    ? `${m.home_score ?? 0}–${m.away_score ?? 0}`
                    : new Date(m.scheduled_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

function StatItem({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statValue, bold && styles.statBold]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  muted: { opacity: 0.5 },
  header: { alignItems: 'center', marginBottom: 28 },
  teamName: { fontSize: 26, fontWeight: '800' },
  shortName: { fontSize: 16, opacity: 0.45, marginTop: 2 },
  groupBadge: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  groupBadgeText: { fontSize: 13, fontWeight: '600' },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  standingRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
  },
  statItem: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  statValue: { fontSize: 18, fontWeight: '700' },
  statBold: { color: '#2563eb' },
  statLabel: { fontSize: 11, opacity: 0.5, marginTop: 2 },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  matchDate: { width: 60, fontSize: 12, opacity: 0.55 },
  matchVs: { flex: 1, fontSize: 14, fontWeight: '500' },
  matchScore: { fontSize: 14, fontWeight: '700', width: 56, textAlign: 'right' },
});
