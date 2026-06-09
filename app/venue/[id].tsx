import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVenue, useVenueMatches } from '@/hooks/useVenue';
import { LoadingState } from '@/components/shared/LoadingState';

export default function VenueDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { data: venue, isLoading } = useVenue(id);
  const { data: matches } = useVenueMatches(id);

  if (isLoading) return <LoadingState message="Loading venue…" />;
  if (!venue) return (
    <View style={styles.center}><Text style={styles.muted}>Venue not found.</Text></View>
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.venueName}>{venue.name}</Text>
        <Text style={styles.location}>{venue.city}, {venue.country}</Text>
        {venue.capacity && (
          <Text style={styles.capacity}>
            {venue.capacity.toLocaleString()} capacity
          </Text>
        )}
      </View>

      <View style={styles.infoCard}>
        <InfoRow label="City"     value={venue.city} />
        <InfoRow label="Country"  value={venue.country} />
        {venue.capacity && (
          <InfoRow label="Capacity" value={venue.capacity.toLocaleString()} last />
        )}
      </View>

      {(matches?.length ?? 0) > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Matches at this venue</Text>
          {matches!.map((m) => {
            const hasScore = m.status === 'finished' || m.status === 'live';
            return (
              <Pressable
                key={m.id}
                style={styles.matchRow}
                onPress={() => router.push(`/match/${m.id}`)}
              >
                <View style={styles.matchTeams}>
                  <Text style={styles.matchTeamName} numberOfLines={1}>
                    {m.home_team.name}
                  </Text>
                  <Text style={styles.matchScore}>
                    {hasScore
                      ? `${m.home_score ?? 0} – ${m.away_score ?? 0}`
                      : new Date(m.scheduled_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </Text>
                  <Text style={[styles.matchTeamName, styles.rightAlign]} numberOfLines={1}>
                    {m.away_team.name}
                  </Text>
                </View>
                <Text style={styles.matchMeta}>
                  {m.group?.name ?? m.round.replace(/_/g, ' ')} ·{' '}
                  {new Date(m.scheduled_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {(matches?.length ?? 0) === 0 && (
        <View style={styles.empty}>
          <Text style={styles.muted}>No matches scheduled here yet.</Text>
        </View>
      )}
    </ScrollView>
  );
}

function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.infoRow, !last && styles.infoRowBorder]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  muted: { opacity: 0.5 },
  header: { alignItems: 'center', marginBottom: 24 },
  venueName: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  location: { fontSize: 15, opacity: 0.55, marginTop: 4 },
  capacity: { fontSize: 13, opacity: 0.45, marginTop: 4 },
  infoCard: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 24,
  },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 14 },
  infoRowBorder: { borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  infoLabel: { fontSize: 13, opacity: 0.55 },
  infoValue: { fontSize: 13, fontWeight: '500' },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  matchRow: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  matchTeams: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  matchTeamName: { flex: 1, fontSize: 13, fontWeight: '600' },
  rightAlign: { textAlign: 'right' },
  matchScore: { fontSize: 14, fontWeight: '700', minWidth: 70, textAlign: 'center' },
  matchMeta: { fontSize: 11, opacity: 0.5, textTransform: 'capitalize' },
  empty: { alignItems: 'center', padding: 40 },
});
