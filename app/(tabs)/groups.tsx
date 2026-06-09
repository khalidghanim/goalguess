import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useGroups, useGroupStandings } from '@/hooks/useGroups';
import { LoadingState } from '@/components/shared/LoadingState';
import type { GroupStandingWithTeam } from '@/types/queries';

function StandingsTable({ standings, onTeamPress }: {
  standings: GroupStandingWithTeam[];
  onTeamPress: (teamId: string) => void;
}) {
  return (
    <View style={styles.table}>
      {/* Header */}
      <View style={[styles.row, styles.headerRow]}>
        <Text style={[styles.cell, styles.posCell, styles.headerCell]}>#</Text>
        <Text style={[styles.cell, styles.teamCell, styles.headerCell]}>Team</Text>
        <Text style={[styles.cell, styles.numCell, styles.headerCell]}>P</Text>
        <Text style={[styles.cell, styles.numCell, styles.headerCell]}>W</Text>
        <Text style={[styles.cell, styles.numCell, styles.headerCell]}>D</Text>
        <Text style={[styles.cell, styles.numCell, styles.headerCell]}>L</Text>
        <Text style={[styles.cell, styles.numCell, styles.headerCell]}>GD</Text>
        <Text style={[styles.cell, styles.numCell, styles.headerCell]}>Pts</Text>
      </View>
      {standings.map((s, i) => (
        <Pressable
          key={s.id}
          style={[styles.row, i < standings.length - 1 && styles.rowBorder]}
          onPress={() => onTeamPress(s.team_id)}
        >
          <Text style={[styles.cell, styles.posCell]}>{s.position ?? i + 1}</Text>
          <Text style={[styles.cell, styles.teamCell]} numberOfLines={1}>
            {s.team.name}
          </Text>
          <Text style={[styles.cell, styles.numCell]}>{s.played}</Text>
          <Text style={[styles.cell, styles.numCell]}>{s.won}</Text>
          <Text style={[styles.cell, styles.numCell]}>{s.drawn}</Text>
          <Text style={[styles.cell, styles.numCell]}>{s.lost}</Text>
          <Text style={[styles.cell, styles.numCell]}>
            {s.goal_difference > 0 ? `+${s.goal_difference}` : s.goal_difference}
          </Text>
          <Text style={[styles.cell, styles.numCell, styles.ptsCell]}>{s.points}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function GroupsScreen() {
  const router = useRouter();
  const { data: groups, isLoading: loadingGroups } = useGroups();
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

  const activeGroupId = selectedGroupId || groups?.[0]?.id || '';

  const { data: standings, isLoading: loadingStandings } = useGroupStandings(activeGroupId);

  if (loadingGroups) return <LoadingState message="Loading groups…" />;

  return (
    <View style={styles.container}>
      {/* Group selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.groupSelector}
      >
        {(groups ?? []).map((g) => {
          const isActive = (selectedGroupId || groups?.[0]?.id) === g.id;
          return (
            <Pressable
              key={g.id}
              style={[styles.groupTab, isActive && styles.groupTabActive]}
              onPress={() => setSelectedGroupId(g.id)}
            >
              <Text style={[styles.groupTabText, isActive && styles.groupTabTextActive]}>
                {g.name.replace('Group ', '')}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Active group header */}
      <View style={styles.groupHeader}>
        <Text style={styles.groupName}>
          {groups?.find((g) => g.id === activeGroupId)?.name ?? ''}
        </Text>
      </View>

      {loadingStandings && <LoadingState message="Loading standings…" />}

      {!loadingStandings && (standings?.length ?? 0) > 0 && (
        <StandingsTable
          standings={standings ?? []}
          onTeamPress={(id) => router.push(`/team/${id}`)}
        />
      )}

      {!loadingStandings && (standings?.length ?? 0) === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Standings not yet available.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  groupSelector: {
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  groupTab: {
    borderWidth: 1,
    borderColor: '#cbd5e0',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  groupTabActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  groupTabText: { fontSize: 14, fontWeight: '500' },
  groupTabTextActive: { color: '#fff' },
  groupHeader: { paddingHorizontal: 16, paddingBottom: 10 },
  groupName: { fontSize: 18, fontWeight: '700' },
  table: { marginHorizontal: 16, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, overflow: 'hidden' },
  headerRow: { backgroundColor: '#f7fafc' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 10 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  cell: { fontSize: 13 },
  headerCell: { fontWeight: '600', fontSize: 12, opacity: 0.6 },
  posCell: { width: 24, textAlign: 'center' },
  teamCell: { flex: 1, marginLeft: 6 },
  numCell: { width: 30, textAlign: 'center' },
  ptsCell: { fontWeight: '700' },
  empty: { alignItems: 'center', padding: 40 },
  emptyText: { opacity: 0.5 },
});
