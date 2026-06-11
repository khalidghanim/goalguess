import { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { hapticImpact, hapticNotify, Impact, Notify } from '@/lib/haptics';
import { Ionicons } from '@expo/vector-icons';
import { useAllTeams } from '@/hooks/useTeam';
import { useMatches } from '@/hooks/useMatches';
import {
  useTournamentWinnerPrediction,
  useUpsertTournamentWinnerPrediction,
} from '@/hooks/useTournamentWinnerPrediction';
import { useCountdown } from '@/hooks/useCountdown';
import { FlagImage } from '@/components/shared/FlagImage';
import { LoadingState } from '@/components/shared/LoadingState';
import { Colors, Radius, Shadow } from '@/lib/theme';
import { DEFAULT_SCORING } from '@/constants/scoring';

const COMPETITION_ID = 'a1000000-0000-0000-0000-000000000001';

export default function TournamentWinnerScreen() {
  const router = useRouter();

  const { data: teams, isLoading: loadingTeams } = useAllTeams();
  const { data: allMatches, isLoading: loadingMatches } = useMatches();
  const { data: existing, isLoading: loadingExisting } = useTournamentWinnerPrediction(COMPETITION_ID);
  const { mutateAsync: upsert, isPending: saving } = useUpsertTournamentWinnerPrediction();

  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  useEffect(() => {
    if (existing?.winner_team_id) setSelectedTeamId(existing.winner_team_id);
  }, [existing]);

  // Lock before the first match of the tournament
  const lockTime =
    (allMatches ?? [])
      .filter((m) => m.status === 'scheduled')
      .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0]
      ?.scheduled_at ?? new Date(Date.now() + 86_400_000).toISOString();

  const countdown = useCountdown(lockTime);
  const isLocked = countdown.expired;

  const selectedTeam = (teams ?? []).find((t) => t.id === selectedTeamId);

  async function handleSave() {
    if (!selectedTeamId) {
      hapticNotify(Notify.Warning);
      Alert.alert('No team selected', 'Pick a team to win the World Cup.');
      return;
    }
    try {
      await upsert({ competitionId: COMPETITION_ID, winnerTeamId: selectedTeamId });
      hapticNotify(Notify.Success);
      Alert.alert(
        'Saved!',
        `${selectedTeam?.name ?? 'Your team'} to win the World Cup. Good luck!`,
        [{ text: 'OK', onPress: () => router.back() }],
      );
    } catch (err) {
      hapticNotify(Notify.Error);
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to save.');
    }
  }

  if (loadingTeams || loadingMatches || loadingExisting) {
    return <LoadingState message="Loading…" />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Tournament Winner</Text>
        <Text style={styles.subtitle}>Pick the team you think will win the 2026 World Cup</Text>

        {/* Lock badge */}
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

        {/* Current pick banner */}
        {selectedTeam && (
          <View style={styles.currentPick}>
            <FlagImage code={selectedTeam.short_name} size={32} />
            <View style={styles.currentPickInfo}>
              <Text style={styles.currentPickLabel}>Your pick</Text>
              <Text style={styles.currentPickName}>{selectedTeam.name}</Text>
            </View>
            <View style={styles.pointsBadge}>
              <Ionicons name="star" size={12} color={Colors.accent} />
              <Text style={styles.pointsBadgeText}>{DEFAULT_SCORING.correctTournamentWinner} pts</Text>
            </View>
          </View>
        )}
      </View>

      {/* Team grid */}
      <FlatList
        data={teams ?? []}
        keyExtractor={(t) => t.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.grid}
        renderItem={({ item: team }) => {
          const isSelected = team.id === selectedTeamId;
          return (
            <Pressable
              style={[
                styles.teamCard,
                isSelected && styles.teamCardSelected,
                isLocked && !isSelected && styles.teamCardDisabled,
              ]}
              onPress={() => {
                if (isLocked) return;
                hapticImpact(Impact.Light);
                setSelectedTeamId(isSelected ? null : team.id);
              }}
              disabled={isLocked && !isSelected}
            >
              <FlagImage code={team.short_name} size={44} />
              <Text style={[styles.teamName, isSelected && styles.teamNameSelected]} numberOfLines={1}>
                {team.name}
              </Text>
              <Text style={[styles.teamCode, isSelected && styles.teamCodeSelected]}>
                {team.short_name}
              </Text>
              {isSelected && (
                <View style={styles.checkBadge}>
                  <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                </View>
              )}
            </Pressable>
          );
        }}
      />

      {/* Save button */}
      {!isLocked && (
        <View style={styles.footer}>
          <Pressable
            style={[styles.button, (!selectedTeamId || saving) && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={!selectedTeamId || saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>
                {existing ? 'Update Pick' : 'Confirm Pick'}
              </Text>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },

  header: { padding: 20, paddingBottom: 12, backgroundColor: Colors.card, ...Shadow.sm },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text, textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', marginBottom: 14 },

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
    marginBottom: 14,
  },
  lockBadgeLocked: { borderColor: Colors.live },
  lockText: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  lockTextLocked: { color: Colors.live },

  currentPick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    padding: 12,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  currentPickInfo: { flex: 1 },
  currentPickLabel: { fontSize: 10, fontWeight: '700', color: Colors.primary, textTransform: 'uppercase', letterSpacing: 0.5 },
  currentPickName: { fontSize: 15, fontWeight: '800', color: Colors.text, marginTop: 1 },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accentLight,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pointsBadgeText: { fontSize: 12, fontWeight: '800', color: Colors.warning },

  grid: { padding: 12, paddingBottom: 100 },
  row: { gap: 10 },
  teamCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    ...Shadow.sm,
  },
  teamCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  teamCardDisabled: { opacity: 0.5 },
  teamName: { fontSize: 12, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  teamNameSelected: { color: Colors.primary },
  teamCode: { fontSize: 11, color: Colors.textMuted },
  teamCodeSelected: { color: Colors.primary, fontWeight: '700' },
  checkBadge: { position: 'absolute', top: 8, right: 8 },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
