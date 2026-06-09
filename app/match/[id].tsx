import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMatch } from '@/hooks/useMatches';
import { LoadingState } from '@/components/shared/LoadingState';

function ScoreDisplay({ match }: { match: NonNullable<ReturnType<typeof useMatch>['data']> }) {
  const hasScore = match.status === 'finished' || match.status === 'live';

  return (
    <View style={styles.scoreBlock}>
      <View style={styles.teamBlock}>
        <Text style={styles.teamShort}>{match.home_team.short_name}</Text>
        <Text style={styles.teamFull} numberOfLines={2}>{match.home_team.name}</Text>
      </View>
      <View style={styles.scoreCenter}>
        {hasScore ? (
          <Text style={styles.score}>
            {match.home_score ?? 0} – {match.away_score ?? 0}
          </Text>
        ) : (
          <>
            <Text style={styles.vs}>vs</Text>
            <Text style={styles.kickoff}>
              {new Date(match.scheduled_at).toLocaleString(undefined, {
                month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit',
              })}
            </Text>
          </>
        )}
        {match.status === 'live' && (
          <View style={styles.liveBadge}><Text style={styles.liveText}>LIVE</Text></View>
        )}
        {match.status === 'finished' && (
          <Text style={styles.ftText}>Full Time</Text>
        )}
      </View>
      <View style={[styles.teamBlock, styles.teamRight]}>
        <Text style={styles.teamShort}>{match.away_team.short_name}</Text>
        <Text style={[styles.teamFull, { textAlign: 'right' }]} numberOfLines={2}>
          {match.away_team.name}
        </Text>
      </View>
    </View>
  );
}

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: match, isLoading, error } = useMatch(id);

  if (isLoading) return <LoadingState message="Loading match…" />;
  if (error || !match) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Match not found.</Text>
      </View>
    );
  }

  const round = match.group?.name ?? match.round.replace(/_/g, ' ');

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Round / competition */}
      <Text style={styles.roundLabel}>{round}</Text>

      {/* Score / vs */}
      <ScoreDisplay match={match} />

      {/* Match info */}
      <View style={styles.infoSection}>
        {match.venue && (
          <Pressable
            style={styles.infoRow}
            onPress={() => router.push(`/venue/${match.venue!.id}`)}
          >
            <Text style={styles.infoLabel}>Venue</Text>
            <Text style={[styles.infoValue, styles.link]}>
              {match.venue.name}, {match.venue.city}
            </Text>
          </Pressable>
        )}
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Date</Text>
          <Text style={styles.infoValue}>
            {new Date(match.scheduled_at).toLocaleDateString(undefined, {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
            })}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Kick-off</Text>
          <Text style={styles.infoValue}>
            {new Date(match.scheduled_at).toLocaleTimeString(undefined, {
              hour: '2-digit', minute: '2-digit',
            })}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Round</Text>
          <Text style={[styles.infoValue, { textTransform: 'capitalize' }]}>
            {match.round.replace(/_/g, ' ')}
          </Text>
        </View>
      </View>

      {/* Predict button */}
      {match.status === 'scheduled' && (
        <Pressable
          style={styles.predictButton}
          onPress={() => router.push(`/predict/${match.id}`)}
        >
          <Text style={styles.predictButtonText}>Make Prediction</Text>
        </Pressable>
      )}

      {/* Team links */}
      <View style={styles.teamLinks}>
        <Pressable
          style={styles.teamLinkCard}
          onPress={() => router.push(`/team/${match.home_team.id}`)}
        >
          <Text style={styles.teamLinkLabel}>Home</Text>
          <Text style={styles.teamLinkName}>{match.home_team.name}</Text>
        </Pressable>
        <Pressable
          style={styles.teamLinkCard}
          onPress={() => router.push(`/team/${match.away_team.id}`)}
        >
          <Text style={styles.teamLinkLabel}>Away</Text>
          <Text style={[styles.teamLinkName, { textAlign: 'right' }]}>{match.away_team.name}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  roundLabel: { textAlign: 'center', fontSize: 13, opacity: 0.55, textTransform: 'capitalize', marginBottom: 16 },
  scoreBlock: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 28 },
  teamBlock: { flex: 1, alignItems: 'center' },
  teamRight: { alignItems: 'center' },
  teamShort: { fontSize: 28, fontWeight: '800' },
  teamFull: { fontSize: 13, opacity: 0.6, textAlign: 'center', marginTop: 4 },
  scoreCenter: { alignItems: 'center', minWidth: 90 },
  score: { fontSize: 36, fontWeight: '800' },
  vs: { fontSize: 20, fontWeight: '700', opacity: 0.4 },
  kickoff: { fontSize: 13, opacity: 0.6, marginTop: 4, textAlign: 'center' },
  liveBadge: { marginTop: 8, backgroundColor: '#dc2626', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  liveText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  ftText: { fontSize: 12, opacity: 0.5, marginTop: 6 },
  infoSection: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  infoLabel: { fontSize: 13, opacity: 0.55 },
  infoValue: { fontSize: 13, fontWeight: '500', maxWidth: '60%', textAlign: 'right' },
  link: { color: '#2563eb' },
  teamLinks: { flexDirection: 'row', gap: 12 },
  teamLinkCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 14,
  },
  teamLinkLabel: { fontSize: 11, opacity: 0.5, marginBottom: 4 },
  teamLinkName: { fontSize: 14, fontWeight: '600' },
  errorText: { opacity: 0.5 },
  predictButton: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 20,
  },
  predictButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
