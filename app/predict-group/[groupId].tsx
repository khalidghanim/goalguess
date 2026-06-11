import { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { hapticImpact, hapticNotify, Impact, Notify } from '@/lib/haptics';
import { Ionicons } from '@expo/vector-icons';
import { useGroups, useGroupStandings } from '@/hooks/useGroups';
import { useMatches } from '@/hooks/useMatches';
import {
  useGroupQualifierPrediction,
  useUpsertGroupQualifierPrediction,
} from '@/hooks/useGroupQualifierPredictions';
import { useCountdown } from '@/hooks/useCountdown';
import { FlagImage } from '@/components/shared/FlagImage';
import { LoadingState } from '@/components/shared/LoadingState';
import { Colors, Radius, Shadow } from '@/lib/theme';
import { DEFAULT_SCORING } from '@/constants/scoring';

type Selection = { first: string | null; second: string | null };

function positionLabel(pos: '1st' | '2nd') {
  return pos === '1st' ? '1st Place' : '2nd Place';
}

export default function PredictGroupScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const router = useRouter();

  const { data: groups } = useGroups();
  const group = groups?.find((g) => g.id === groupId);

  const { data: standings, isLoading: loadingStandings } = useGroupStandings(groupId);
  const { data: groupMatches, isLoading: loadingMatches } = useMatches({ groupId });
  const { data: existing, isLoading: loadingExisting } = useGroupQualifierPrediction(groupId);
  const { mutateAsync: upsert, isPending: saving } = useUpsertGroupQualifierPrediction();

  const [selection, setSelection] = useState<Selection>({ first: null, second: null });

  useEffect(() => {
    if (existing) {
      setSelection({
        first: existing.first_place_team_id ?? null,
        second: existing.second_place_team_id ?? null,
      });
    }
  }, [existing]);

  // Lock at the earliest scheduled match of this group
  const lockTime =
    (groupMatches ?? [])
      .filter((m) => m.status === 'scheduled')
      .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0]
      ?.scheduled_at ?? new Date(Date.now() + 86_400_000).toISOString();

  const countdown = useCountdown(lockTime);
  const isLocked = countdown.expired;

  const teams = (standings ?? []).map((s) => s.team);

  function handleTeamTap(teamId: string) {
    if (isLocked) return;
    hapticImpact(Impact.Light);
    setSelection((prev) => {
      if (prev.first === teamId) return { ...prev, first: null };
      if (prev.second === teamId) return { ...prev, second: null };
      if (!prev.first) return { ...prev, first: teamId };
      if (!prev.second) return { ...prev, second: teamId };
      // Both taken — new team replaces 1st, old 1st becomes 2nd
      return { first: teamId, second: prev.first };
    });
  }

  function getPosition(teamId: string): '1st' | '2nd' | null {
    if (selection.first === teamId) return '1st';
    if (selection.second === teamId) return '2nd';
    return null;
  }

  function findTeam(id: string | null) {
    return teams.find((t) => t.id === id);
  }

  async function handleSave() {
    if (!selection.first || !selection.second) {
      hapticNotify(Notify.Warning);
      Alert.alert('Incomplete', 'Pick both 1st and 2nd place teams before saving.');
      return;
    }
    try {
      await upsert({
        groupId,
        firstPlaceTeamId: selection.first,
        secondPlaceTeamId: selection.second,
      });
      hapticNotify(Notify.Success);
      Alert.alert('Saved!', 'Your group prediction has been saved.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      hapticNotify(Notify.Error);
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to save.');
    }
  }

  if (loadingStandings || loadingMatches || loadingExisting) {
    return <LoadingState message="Loading…" />;
  }

  const canSave = !!selection.first && !!selection.second && !isLocked;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Title */}
      <Text style={styles.title}>{group?.name ?? 'Group'} Prediction</Text>
      <Text style={styles.subtitle}>Pick which 2 teams advance to the Round of 32</Text>

      {/* Lock status */}
      <View style={[styles.lockBadge, isLocked && styles.lockBadgeLocked]}>
        <Ionicons
          name={isLocked ? 'lock-closed' : 'time-outline'}
          size={14}
          color={isLocked ? Colors.live : Colors.primary}
        />
        <Text style={[styles.lockText, isLocked && styles.lockTextLocked]}>
          {isLocked ? 'Predictions closed' : `Closes in ${countdown.formatted}`}
        </Text>
      </View>

      {/* Selection slots */}
      <View style={styles.slotsRow}>
        {(['first', 'second'] as const).map((key) => {
          const label = key === 'first' ? '1st Place' : '2nd Place';
          const team = findTeam(selection[key]);
          const color = key === 'first' ? Colors.success : Colors.primary;
          const bgColor = key === 'first' ? Colors.successLight : Colors.primaryLight;
          return (
            <View key={key} style={[styles.slot, { borderColor: color, backgroundColor: bgColor }]}>
              <Text style={[styles.slotLabel, { color }]}>{label}</Text>
              {team ? (
                <View style={styles.slotTeam}>
                  <FlagImage code={team.short_name} size={28} />
                  <Text style={styles.slotTeamName}>{team.short_name}</Text>
                </View>
              ) : (
                <Text style={styles.slotEmpty}>—</Text>
              )}
            </View>
          );
        })}
      </View>

      {/* Team picker */}
      <View style={styles.teamList}>
        {teams.map((team) => {
          const pos = getPosition(team.id);
          const isFirst = pos === '1st';
          const isSecond = pos === '2nd';
          return (
            <Pressable
              key={team.id}
              style={[
                styles.teamCard,
                isFirst && styles.teamCardFirst,
                isSecond && styles.teamCardSecond,
                isLocked && styles.teamCardDisabled,
              ]}
              onPress={() => handleTeamTap(team.id)}
              disabled={isLocked}
            >
              <FlagImage code={team.short_name} size={40} />
              <View style={styles.teamInfo}>
                <Text style={styles.teamName}>{team.name}</Text>
                <Text style={styles.teamCode}>{team.short_name}</Text>
              </View>
              {pos ? (
                <View style={[styles.posBadge, isFirst ? styles.posBadgeFirst : styles.posBadgeSecond]}>
                  <Text style={[styles.posText, isFirst ? styles.posTextFirst : styles.posTextSecond]}>
                    {positionLabel(pos)}
                  </Text>
                </View>
              ) : (
                <Ionicons name="add-circle-outline" size={26} color={Colors.textMuted} />
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Points info */}
      <View style={styles.pointsInfo}>
        <Ionicons name="star-outline" size={14} color={Colors.accent} />
        <Text style={styles.pointsInfoText}>
          {DEFAULT_SCORING.correctGroupQualifier} pts per correct qualifier
          {' · '}+{DEFAULT_SCORING.correctGroupPosition} pts for exact position
        </Text>
      </View>

      {/* Existing prediction note */}
      {existing && !isLocked && (
        <Text style={styles.editHint}>
          Updating your existing prediction
        </Text>
      )}

      {/* Save */}
      {!isLocked && (
        <Pressable
          style={[styles.button, (!canSave || saving) && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={!canSave || saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              {existing ? 'Update Prediction' : 'Save Prediction'}
            </Text>
          )}
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 40 },

  title: { fontSize: 22, fontWeight: '800', color: Colors.text, textAlign: 'center', marginBottom: 6 },
  subtitle: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', marginBottom: 20 },

  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 24,
  },
  lockBadgeLocked: { borderColor: Colors.live },
  lockText: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  lockTextLocked: { color: Colors.live },

  slotsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  slot: {
    flex: 1,
    borderWidth: 2,
    borderRadius: Radius.md,
    padding: 14,
    alignItems: 'center',
    gap: 8,
  },
  slotLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' },
  slotTeam: { alignItems: 'center', gap: 4 },
  slotTeamName: { fontSize: 14, fontWeight: '700', color: Colors.text },
  slotEmpty: { fontSize: 20, color: Colors.border, fontWeight: '300' },

  teamList: { gap: 10, marginBottom: 20 },
  teamCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    ...Shadow.sm,
  },
  teamCardFirst: { borderColor: Colors.success, backgroundColor: Colors.successLight },
  teamCardSecond: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  teamCardDisabled: { opacity: 0.6 },
  teamInfo: { flex: 1 },
  teamName: { fontSize: 15, fontWeight: '700', color: Colors.text },
  teamCode: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  posBadge: {
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  posBadgeFirst: { backgroundColor: Colors.success },
  posBadgeSecond: { backgroundColor: Colors.primary },
  posText: { fontSize: 11, fontWeight: '800' },
  posTextFirst: { color: '#fff' },
  posTextSecond: { color: '#fff' },

  pointsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
    padding: 12,
    backgroundColor: Colors.accentLight,
    borderRadius: Radius.md,
    marginBottom: 12,
  },
  pointsInfoText: { fontSize: 12, color: Colors.warning, fontWeight: '600' },

  editHint: { fontSize: 12, color: Colors.textMuted, textAlign: 'center', marginBottom: 12 },

  button: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
