import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGroups, useGroupStandings, usePredictedGroupStandings } from '@/hooks/useGroups';
import type { SimulatedTeamRow } from '@/hooks/useGroups';
import { SkeletonGroupRow } from '@/components/shared/SkeletonCard';
import { FlagImage } from '@/components/shared/FlagImage';
import { Colors, Radius, Shadow } from '@/lib/theme';
import type { GroupStandingWithTeam } from '@/types/queries';

// ─── Actual standings table (unchanged) ──────────────────────────────────────

function ActualStandingsTable({ standings, onTeamPress }: {
  standings: GroupStandingWithTeam[];
  onTeamPress: (teamId: string) => void;
}) {
  return (
    <View style={styles.table}>
      <TableHeader />
      {standings.map((s, i) => {
        const isTop2 = i < 2;
        return (
          <Pressable
            key={s.id}
            style={[styles.row, i < standings.length - 1 && styles.rowBorder, isTop2 && styles.rowQualify]}
            onPress={() => onTeamPress(s.team_id)}
          >
            <View style={[styles.posCol, styles.posContainer]}>
              {isTop2
                ? <View style={styles.qualifyDot} />
                : <Text style={styles.pos}>{s.position ?? i + 1}</Text>}
            </View>
            <View style={styles.teamCol}>
              <FlagImage code={s.team.short_name} size={22} />
              <Text style={styles.teamName} numberOfLines={1}>{s.team.short_name}</Text>
            </View>
            <Text style={[styles.cell, styles.numCol]}>{s.played}</Text>
            <Text style={[styles.cell, styles.numCol]}>{s.won}</Text>
            <Text style={[styles.cell, styles.numCol]}>{s.drawn}</Text>
            <Text style={[styles.cell, styles.numCol]}>{s.lost}</Text>
            <Text style={[styles.cell, styles.numCol]}>
              {s.goal_difference > 0 ? `+${s.goal_difference}` : s.goal_difference}
            </Text>
            <Text style={[styles.cell, styles.ptsCol, styles.pts]}>{s.points}</Text>
          </Pressable>
        );
      })}
      <View style={styles.legend}>
        <View style={styles.qualifyDot} />
        <Text style={styles.legendText}>Advances to Round of 32</Text>
      </View>
    </View>
  );
}

// ─── Predicted standings table ────────────────────────────────────────────────

function PredictedStandingsTable({ rows, total, predicted, onTeamPress }: {
  rows: SimulatedTeamRow[];
  total: number;
  predicted: number;
  onTeamPress: (teamId: string) => void;
}) {
  const allUnpredicted = predicted === 0;

  return (
    <View>
      {/* Prediction count badge */}
      <View style={styles.predBadgeRow}>
        <Ionicons
          name={allUnpredicted ? 'alert-circle-outline' : 'stats-chart-outline'}
          size={14}
          color={allUnpredicted ? Colors.textMuted : Colors.warning}
        />
        <Text style={[styles.predBadgeText, allUnpredicted && styles.predBadgeTextMuted]}>
          {allUnpredicted
            ? 'No predictions yet — predict fixtures to see your standings'
            : `Based on ${predicted} of ${total} match prediction${predicted !== 1 ? 's' : ''}`}
        </Text>
      </View>

      <View style={styles.table}>
        <TableHeader />
        {rows.map((row, i) => {
          const isPredTop2 = i < 2;
          const hasData = row.played > 0;
          return (
            <Pressable
              key={row.teamId}
              style={[
                styles.row,
                i < rows.length - 1 && styles.rowBorder,
                isPredTop2 && styles.rowPredQualify,
              ]}
              onPress={() => onTeamPress(row.teamId)}
            >
              <View style={[styles.posCol, styles.posContainer]}>
                {isPredTop2
                  ? <View style={styles.predQualifyDot} />
                  : <Text style={styles.pos}>{i + 1}</Text>}
              </View>
              <View style={styles.teamCol}>
                <FlagImage code={row.team.short_name} size={22} />
                <Text style={styles.teamName} numberOfLines={1}>{row.team.short_name}</Text>
              </View>
              <Text style={[styles.cell, styles.numCol]}>{hasData ? row.played : '—'}</Text>
              <Text style={[styles.cell, styles.numCol]}>{hasData ? row.won : '—'}</Text>
              <Text style={[styles.cell, styles.numCol]}>{hasData ? row.drawn : '—'}</Text>
              <Text style={[styles.cell, styles.numCol]}>{hasData ? row.lost : '—'}</Text>
              <Text style={[styles.cell, styles.numCol]}>
                {hasData
                  ? (row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff)
                  : '—'}
              </Text>
              <Text style={[styles.cell, styles.ptsCol, hasData && styles.pts]}>
                {hasData ? row.points : '—'}
              </Text>
            </Pressable>
          );
        })}
        <View style={styles.legend}>
          <View style={styles.predQualifyDot} />
          <Text style={styles.legendText}>Predicted to advance</Text>
        </View>
      </View>
    </View>
  );
}

// ─── Shared table header ──────────────────────────────────────────────────────

function TableHeader() {
  return (
    <View style={styles.tableHeader}>
      <Text style={[styles.hCell, styles.posCol]}>#</Text>
      <Text style={[styles.hCell, styles.teamCol]}>Team</Text>
      <Text style={[styles.hCell, styles.numCol]}>P</Text>
      <Text style={[styles.hCell, styles.numCol]}>W</Text>
      <Text style={[styles.hCell, styles.numCol]}>D</Text>
      <Text style={[styles.hCell, styles.numCol]}>L</Text>
      <Text style={[styles.hCell, styles.numCol]}>GD</Text>
      <Text style={[styles.hCell, styles.ptsCol]}>Pts</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

type ViewMode = 'actual' | 'predicted';

export default function GroupsScreen() {
  const router = useRouter();
  const { data: groups, isLoading: loadingGroups } = useGroups();
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewMode>('actual');

  const activeGroupId = selectedGroupId || groups?.[0]?.id || '';
  const activeGroup = groups?.find((g) => g.id === activeGroupId);

  const { data: standings, isLoading: loadingStandings } = useGroupStandings(activeGroupId);
  const { data: predicted, isLoading: loadingPredicted } = usePredictedGroupStandings(activeGroupId);

  const groupLetter = (name: string) => name.replace('Group ', '');

  if (loadingGroups) return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rowSelector}>
        {Array.from({ length: 12 }, (_, i) => (
          <View key={i} style={[styles.gridBtn, { opacity: 0.3 }]} />
        ))}
      </ScrollView>
      <View style={styles.tableWrapper}>
        <View style={styles.table}>
          {Array.from({ length: 4 }, (_, i) => <SkeletonGroupRow key={i} />)}
        </View>
      </View>
    </View>
  );

  const loadingTable = viewMode === 'actual' ? loadingStandings : loadingPredicted;

  return (
    <View style={styles.container}>
      {/* Horizontally scrollable group selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rowSelector}
      >
        {(groups ?? []).map((g) => {
          const isActive = activeGroupId === g.id;
          return (
            <Pressable
              key={g.id}
              style={[styles.gridBtn, isActive && styles.gridBtnActive]}
              onPress={() => setSelectedGroupId(g.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={g.name}
            >
              <Text style={[styles.gridBtnText, isActive && styles.gridBtnTextActive]}>
                {groupLetter(g.name)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Group name + view toggle */}
        <View style={styles.groupHeaderRow}>
          <View style={styles.groupLetterBadge}>
            <Text style={styles.groupLetterBadgeText}>
              {activeGroup ? groupLetter(activeGroup.name) : '—'}
            </Text>
          </View>
          <Text style={styles.groupName}>{activeGroup?.name ?? ''}</Text>

          {/* Segmented control */}
          <View style={styles.toggle}>
            <Pressable
              style={[styles.toggleBtn, viewMode === 'actual' && styles.toggleBtnActive]}
              onPress={() => setViewMode('actual')}
            >
              <Text style={[styles.toggleBtnText, viewMode === 'actual' && styles.toggleBtnTextActive]}>
                Actual
              </Text>
            </Pressable>
            <Pressable
              style={[styles.toggleBtn, viewMode === 'predicted' && styles.toggleBtnPredActive]}
              onPress={() => setViewMode('predicted')}
            >
              <Ionicons
                name="bulb-outline"
                size={12}
                color={viewMode === 'predicted' ? '#fff' : Colors.textMuted}
                style={{ marginRight: 3 }}
              />
              <Text style={[styles.toggleBtnText, viewMode === 'predicted' && styles.toggleBtnTextPredActive]}>
                My Prediction
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Loading */}
        {loadingTable && (
          <View style={styles.tableWrapper}>
            <View style={styles.table}>
              {Array.from({ length: 4 }, (_, i) => <SkeletonGroupRow key={i} />)}
            </View>
          </View>
        )}

        {/* Actual standings */}
        {!loadingTable && viewMode === 'actual' && (
          <>
            {(standings?.length ?? 0) > 0 ? (
              <View style={styles.tableWrapper}>
                <ActualStandingsTable
                  standings={standings ?? []}
                  onTeamPress={(id) => router.push(`/team/${id}`)}
                />
              </View>
            ) : (
              <View style={styles.empty}>
                <Ionicons name="time-outline" size={36} color={Colors.textMuted} />
                <Text style={styles.emptyText}>Standings not yet available</Text>
                <Text style={styles.emptySubtext}>Check back once group matches begin</Text>
              </View>
            )}
          </>
        )}

        {/* Predicted standings */}
        {!loadingTable && viewMode === 'predicted' && (
          <>
            {(predicted?.rows.length ?? 0) > 0 ? (
              <View style={styles.tableWrapper}>
                <PredictedStandingsTable
                  rows={predicted!.rows}
                  total={predicted!.total}
                  predicted={predicted!.predicted}
                  onTeamPress={(id) => router.push(`/team/${id}`)}
                />
              </View>
            ) : (
              <View style={styles.empty}>
                <Ionicons name="bulb-outline" size={36} color={Colors.textMuted} />
                <Text style={styles.emptyText}>Nothing to predict yet</Text>
                <Text style={styles.emptySubtext}>Group team data is still loading</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },

  rowSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  gridBtn: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  gridBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
    ...Shadow.lg,
  },
  gridBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  gridBtnTextActive: {
    color: Colors.textInverse,
  },

  groupHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    flexWrap: 'wrap',
  },
  groupLetterBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupLetterBadgeText: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.primary,
  },
  groupName: { fontSize: 20, fontWeight: '800', color: Colors.text, flex: 1 },

  // ── Segmented toggle ──────────────────────────────────────────────────────
  toggle: {
    flexDirection: 'row',
    backgroundColor: Colors.borderLight,
    borderRadius: Radius.full,
    padding: 2,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  toggleBtnActive: {
    backgroundColor: Colors.primary,
  },
  toggleBtnPredActive: {
    backgroundColor: Colors.warning,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  toggleBtnTextActive: {
    color: '#fff',
  },
  toggleBtnTextPredActive: {
    color: '#fff',
  },

  // ── Prediction badge ──────────────────────────────────────────────────────
  predBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  predBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.warning,
    flex: 1,
  },
  predBadgeTextMuted: {
    color: Colors.textMuted,
  },

  // ── Table ─────────────────────────────────────────────────────────────────
  tableWrapper: { paddingHorizontal: 16, paddingBottom: 24 },
  table: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    overflow: 'hidden',
    ...Shadow.sm,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  hCell: { fontSize: 11, fontWeight: '700', color: Colors.textMuted, textAlign: 'center' },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },

  // Actual qualifier — blue tint
  rowQualify: { backgroundColor: Colors.primaryLight },
  qualifyDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },

  // Predicted qualifier — amber tint
  rowPredQualify: { backgroundColor: '#FFFBEB' },
  predQualifyDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.warning },

  posContainer: { alignItems: 'center', justifyContent: 'center' },
  pos: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600', textAlign: 'center' },
  posCol: { width: 28 },

  teamCol: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 4 },
  teamName: { fontSize: 13, fontWeight: '700', color: Colors.text },

  cell: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  numCol: { width: 30 },
  ptsCol: { width: 30 },
  pts: { fontWeight: '800', color: Colors.text },

  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  legendText: { fontSize: 11, color: Colors.textMuted },

  empty: { alignItems: 'center', padding: 48, gap: 8 },
  emptyText: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
  emptySubtext: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' },
});
