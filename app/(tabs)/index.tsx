import { useEffect, useRef } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useGroups } from '@/hooks/useGroups';
import { useAllTeams } from '@/hooks/useTeam';
import { useMatches } from '@/hooks/useMatches';
import { FlagImage } from '@/components/shared/FlagImage';
import { SkeletonMatchCard } from '@/components/shared/SkeletonCard';
import { Colors, Gradients, Radius, Shadow } from '@/lib/theme';
import type { MatchWithRelations } from '@/types/queries';


function LivePulse() {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.8, duration: 900, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 1, duration: 900, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0, duration: 900, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 1, duration: 0, useNativeDriver: true }),
        ]),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [scale, opacity]);

  return (
    <View style={styles.livePulseContainer}>
      <Animated.View style={[styles.livePulseRing, { transform: [{ scale }], opacity }]} />
      <View style={styles.liveDot} />
    </View>
  );
}

function StatCard({ label, value, icon, loading }: {
  label: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  loading?: boolean;
}) {
  if (loading) {
    return (
      <View style={styles.statCard}>
        <View style={[styles.statIconBg, { backgroundColor: Colors.borderLight }]} />
        <View style={[styles.statBone, { height: 26, width: 40, marginBottom: 4 }]} />
        <View style={[styles.statBone, { height: 11, width: 48 }]} />
      </View>
    );
  }
  return (
    <View style={styles.statCard}>
      <View style={styles.statIconBg}>
        <Ionicons name={icon} size={18} color={Colors.primary} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const EXPLORE_LINKS = [
  { icon: 'calendar-outline' as const,   label: 'All Fixtures',     href: '/(tabs)/fixtures',    color: '#3B82F6', bg: '#EFF6FF' },
  { icon: 'trophy-outline' as const,     label: 'Leagues',          href: '/(tabs)/leagues',     color: '#F59E0B', bg: '#FFFBEB' },
  { icon: 'bulb-outline' as const,       label: 'My Predictions',   href: '/(tabs)/predictions', color: '#8B5CF6', bg: '#F5F3FF' },
  { icon: 'grid-outline' as const,       label: 'Group Standings',  href: '/(tabs)/groups',      color: '#059669', bg: '#ECFDF5' },
  { icon: 'git-branch-outline' as const, label: 'Knockout Bracket', href: '/(tabs)/bracket',     color: '#DC2626', bg: '#FEF2F2' },
] as const;

function ExploreSection() {
  const router = useRouter();
  return (
    <View style={styles.quickLinks}>
      {EXPLORE_LINKS.map((item, index) => (
        <Pressable
          key={item.href}
          style={({ pressed }) => [
            styles.quickLink,
            index < EXPLORE_LINKS.length - 1 && styles.quickLinkBorder,
            pressed && { backgroundColor: Colors.borderLight },
          ]}
          onPress={() => router.push(item.href as any)}
        >
          <View style={[styles.quickLinkIcon, { backgroundColor: item.bg }]}>
            <Ionicons name={item.icon} size={20} color={item.color} />
          </View>
          <Text style={styles.quickLinkLabel}>{item.label}</Text>
          <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
        </Pressable>
      ))}
    </View>
  );
}

function UpcomingMatchCard({ match, onPress }: { match: MatchWithRelations; onPress: () => void }) {
  const isLive = match.status === 'live';
  const isFinished = match.status === 'finished';
  const hasScore = isLive || isFinished;

  return (
    <Pressable
      style={({ pressed }) => [styles.matchCard, pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] }]}
      onPress={onPress}
    >
      {isLive && (
        <View style={styles.matchLiveBanner}>
          <LivePulse />
          <Text style={styles.matchLiveText}>LIVE</Text>
        </View>
      )}
      <Text style={styles.matchMeta}>
        {match.group?.name ?? match.round?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
        {'  ·  '}
        {match.venue?.city ?? '—'}
      </Text>
      <View style={styles.matchTeams}>
        <View style={styles.matchTeam}>
          <FlagImage code={match.home_team.short_name} size={40} />
          <Text style={styles.matchTeamName} numberOfLines={1}>{match.home_team.short_name}</Text>
        </View>
        <View style={styles.matchCenter}>
          {hasScore ? (
            <Text style={styles.matchScore}>{match.home_score ?? 0} – {match.away_score ?? 0}</Text>
          ) : (
            <>
              <Text style={styles.matchDate}>
                {new Date(match.scheduled_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </Text>
              <Text style={styles.matchTime}>
                {new Date(match.scheduled_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </>
          )}
          {isFinished && <Text style={styles.ftLabel}>FT</Text>}
        </View>
        <View style={[styles.matchTeam, { alignItems: 'center' }]}>
          <FlagImage code={match.away_team.short_name} size={40} />
          <Text style={styles.matchTeamName} numberOfLines={1}>{match.away_team.short_name}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const router = useRouter();

  const { data: groups, isLoading: loadingGroups } = useGroups();
  const { data: teams, isLoading: loadingTeams } = useAllTeams();
  const { data: matches, isLoading: loadingMatches } = useMatches();

  const liveMatches = (matches ?? []).filter((m) => m.status === 'live');
  const hasLive = liveMatches.length > 0;
  const upcomingMatches = (matches ?? []).filter((m) => m.status === 'scheduled').slice(0, 3);
  const displayMatches = hasLive ? liveMatches.slice(0, 3) : upcomingMatches;
  const sectionTitle = hasLive
    ? `${liveMatches.length} Match${liveMatches.length > 1 ? 'es' : ''} Live`
    : 'Upcoming Matches';

  const venueCount = new Set((matches ?? []).map((m) => m.venue_id).filter(Boolean)).size;
  const hasFinished = (matches ?? []).some((m) => m.status === 'finished');
  const statusText = hasLive ? 'LIVE NOW' : hasFinished ? 'GROUP STAGE' : 'STARTS JUNE 11';
  const heroGradient = hasLive ? Gradients.heroLive : Gradients.hero;
  const loadingStats = loadingGroups || loadingTeams || loadingMatches;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero */}
      <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroTopRow}>
          <Text style={styles.heroEyebrow}>⚽  FIFA WORLD CUP</Text>
          {hasLive && (
            <View style={styles.heroBadge}>
              <LivePulse />
              <Text style={styles.heroBadgeText}>LIVE</Text>
            </View>
          )}
        </View>
        <Text style={styles.heroTitle}>2026</Text>
        <Text style={styles.heroSub}>USA  ·  CANADA  ·  MEXICO</Text>
        {!hasLive && (
          <View style={styles.heroBadge}>
            <View style={styles.heroBadgeDot} />
            <Text style={styles.heroBadgeText}>{statusText}</Text>
          </View>
        )}
      </LinearGradient>

      {/* Stats */}
      <View style={styles.statsRow}>
        <StatCard label="Groups"  value={String(groups?.length ?? '—')}  icon="grid"     loading={loadingStats} />
        <StatCard label="Teams"   value={String(teams?.length ?? '—')}   icon="people"   loading={loadingStats} />
        <StatCard label="Venues"  value={String(venueCount || '—')}      icon="location" loading={loadingStats} />
      </View>

      {/* Live / Upcoming */}
      {(loadingMatches || displayMatches.length > 0) && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{sectionTitle}</Text>
            <Pressable onPress={() => router.push('/(tabs)/fixtures' as any)}>
              <Text style={styles.sectionLink}>See all</Text>
            </Pressable>
          </View>
          {loadingMatches ? (
            <>
              <SkeletonMatchCard />
              <SkeletonMatchCard />
            </>
          ) : (
            displayMatches.map((m) => (
              <UpcomingMatchCard key={m.id} match={m} onPress={() => router.push(`/match/${m.id}`)} />
            ))
          )}
        </View>
      )}

      {/* Quick links */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Explore</Text>
        <ExploreSection />
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.bg },
  container: { paddingBottom: 36 },

  hero: {
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 36,
    alignItems: 'center',
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  heroEyebrow: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.75)', letterSpacing: 1.5 },
  heroTitle: {
    fontSize: 72,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 76,
    letterSpacing: -2,
  },
  heroSub: { fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 4, letterSpacing: 2, fontWeight: '600' },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: Radius.full,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  heroBadgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ADE80' },
  heroBadgeText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF', letterSpacing: 1.5 },

  livePulseContainer: { width: 10, height: 10, alignItems: 'center', justifyContent: 'center' },
  livePulseRing: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FCA5A5',
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FECACA' },

  statsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  statCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    ...Shadow.sm,
  },
  statIconBg: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statValue: { fontSize: 22, fontWeight: '900', color: Colors.text, letterSpacing: -0.5 },
  statLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '500' },
  statBone: { backgroundColor: Colors.border, borderRadius: 4 },

  section: { paddingHorizontal: 16, paddingTop: 22 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: Colors.text, letterSpacing: -0.3 },
  sectionLink: { fontSize: 13, color: Colors.primary, fontWeight: '600' },

  matchCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: 16,
    marginBottom: 10,
    ...Shadow.sm,
  },
  matchLiveBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  matchLiveText: { fontSize: 10, fontWeight: '800', color: Colors.live, letterSpacing: 1 },
  matchMeta: { fontSize: 11, color: Colors.textMuted, marginBottom: 12, textAlign: 'center', fontWeight: '500' },
  matchTeams: { flexDirection: 'row', alignItems: 'center' },
  matchTeam: { flex: 1, alignItems: 'center', gap: 6 },
  matchTeamName: { fontSize: 12, fontWeight: '700', color: Colors.text },
  matchCenter: { flex: 1, alignItems: 'center' },
  matchScore: { fontSize: 26, fontWeight: '900', color: Colors.text, letterSpacing: -1 },
  matchDate: { fontSize: 13, fontWeight: '700', color: Colors.text },
  matchTime: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  ftLabel: { fontSize: 10, fontWeight: '700', color: Colors.textMuted, marginTop: 4, letterSpacing: 0.5 },

  quickLinks: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  quickLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 12,
  },
  quickLinkBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  quickLinkIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLinkLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: Colors.text },

});
