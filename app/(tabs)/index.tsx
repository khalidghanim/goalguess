import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { MOCK_COMPETITION, MOCK_GROUPS, MOCK_TEAMS, MOCK_VENUES, MOCK_MATCHES_WITH_RELATIONS } from '@/lib/mockData';

export default function HomeScreen() {
  const nextMatches = MOCK_MATCHES_WITH_RELATIONS
    .filter((m) => m.status === 'scheduled')
    .slice(0, 3);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>{MOCK_COMPETITION.name}</Text>
        <Text style={styles.heroSub}>
          {MOCK_COMPETITION.host_countries.join(' · ')}
        </Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{MOCK_COMPETITION.status.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <StatCard label="Groups"  value={String(MOCK_GROUPS.length)} />
        <StatCard label="Teams"   value={String(MOCK_TEAMS.length)} />
        <StatCard label="Venues"  value={String(MOCK_VENUES.length)} />
      </View>

      {nextMatches.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upcoming Matches</Text>
          {nextMatches.map((m) => (
            <Link key={m.id} href={`/match/${m.id}`} style={styles.matchRow}>
              <Text style={styles.matchTeams}>
                {m.home_team.short_name} vs {m.away_team.short_name}
              </Text>
              <Text style={styles.matchMeta}>
                {new Date(m.scheduled_at).toLocaleDateString()} · {m.venue?.city ?? '—'}
              </Text>
            </Link>
          ))}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Links</Text>
        <Link href="/(tabs)/fixtures" style={styles.link}>View all fixtures →</Link>
        <Link href="/(tabs)/groups"   style={styles.link}>Group standings →</Link>
        <Link href="/(tabs)/bracket"  style={styles.link}>Knockout bracket →</Link>
      </View>
    </ScrollView>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  hero: { alignItems: 'center', marginBottom: 24 },
  heroTitle: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  heroSub: { fontSize: 14, opacity: 0.6, marginTop: 4 },
  statusBadge: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  statusText: { fontSize: 11, fontWeight: '600', letterSpacing: 0.5 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  statValue: { fontSize: 26, fontWeight: '700' },
  statLabel: { fontSize: 12, opacity: 0.55, marginTop: 2 },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  matchRow: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    display: 'flex',
  },
  matchTeams: { fontSize: 14, fontWeight: '600' },
  matchMeta: { fontSize: 12, opacity: 0.55, marginTop: 2 },
  link: { fontSize: 15, color: '#2563eb', marginBottom: 10 },
});
