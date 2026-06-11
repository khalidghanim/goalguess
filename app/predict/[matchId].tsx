import { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { hapticNotify, Notify } from '@/lib/haptics';
import { useMatch } from '@/hooks/useMatches';
import { useMyPrediction, useUpsertPrediction } from '@/hooks/usePredictions';
import { useCountdown } from '@/hooks/useCountdown';
import { LoadingState } from '@/components/shared/LoadingState';

function ResultLabel({ home, away }: { home: number; away: number }) {
  const label = home > away ? 'Home Win' : away > home ? 'Away Win' : 'Draw';
  return <Text style={styles.resultLabel}>{label}</Text>;
}

function ScoreInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
}) {
  return (
    <TextInput
      style={[styles.scoreInput, disabled && styles.scoreInputDisabled]}
      value={value}
      onChangeText={(t) => {
        const n = t.replace(/[^0-9]/g, '');
        if (n === '' || (parseInt(n, 10) >= 0 && parseInt(n, 10) <= 30)) onChange(n);
      }}
      keyboardType="number-pad"
      maxLength={2}
      editable={!disabled}
      selectTextOnFocus
    />
  );
}

export default function PredictScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const router = useRouter();

  const { data: match, isLoading: loadingMatch } = useMatch(matchId);
  const { data: existing, isLoading: loadingPrediction } = useMyPrediction(matchId);
  const { mutateAsync: upsert, isPending: saving } = useUpsertPrediction();

  const [homeScore, setHomeScore] = useState('');
  const [awayScore, setAwayScore] = useState('');

  // Pre-fill from existing prediction
  useEffect(() => {
    if (existing) {
      setHomeScore(String(existing.home_score ?? ''));
      setAwayScore(String(existing.away_score ?? ''));
    }
  }, [existing]);

  const countdown = useCountdown(match?.scheduled_at ?? new Date(Date.now() + 86_400_000).toISOString());

  const isLocked =
    !match ||
    match.status !== 'scheduled' ||
    countdown.expired ||
    existing?.is_locked === true;

  async function handleSubmit() {
    if (isLocked) return;
    const home = parseInt(homeScore, 10);
    const away = parseInt(awayScore, 10);
    if (isNaN(home) || isNaN(away)) {
      hapticNotify(Notify.Error);
      Alert.alert('Invalid score', 'Please enter a valid score for both teams.');
      return;
    }
    try {
      await upsert({ matchId, homeScore: home, awayScore: away });
      hapticNotify(Notify.Success);
      Alert.alert('Saved', 'Your prediction has been saved.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      hapticNotify(Notify.Error);
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to save prediction.');
    }
  }

  if (loadingMatch || loadingPrediction) return <LoadingState message="Loading…" />;
  if (!match) return <View style={styles.center}><Text style={styles.muted}>Match not found.</Text></View>;

  const homeNum = parseInt(homeScore, 10);
  const awayNum = parseInt(awayScore, 10);
  const scoresEntered = !isNaN(homeNum) && !isNaN(awayNum) && homeScore !== '' && awayScore !== '';

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        {/* Match info */}
        <Text style={styles.roundLabel}>
          {match.group?.name ?? match.round.replace(/_/g, ' ')}
        </Text>

        <View style={styles.teamsRow}>
          <Text style={styles.teamName} numberOfLines={2}>{match.home_team.name}</Text>
          <Text style={styles.vsText}>vs</Text>
          <Text style={[styles.teamName, styles.teamRight]} numberOfLines={2}>{match.away_team.name}</Text>
        </View>

        {/* Countdown / lock status */}
        <View style={[styles.countdownBadge, isLocked && styles.countdownLocked]}>
          <Text style={[styles.countdownText, isLocked && styles.countdownTextLocked]}>
            {isLocked
              ? existing?.is_locked ? 'Prediction locked' : 'Predictions closed'
              : `Closes in ${countdown.formatted}`}
          </Text>
        </View>

        {/* Score inputs */}
        <View style={styles.inputsRow}>
          <View style={styles.inputBlock}>
            <Text style={styles.teamShort}>{match.home_team.short_name}</Text>
            <ScoreInput value={homeScore} onChange={setHomeScore} disabled={isLocked} />
          </View>

          <View style={styles.inputSeparator}>
            <Text style={styles.dash}>—</Text>
            {scoresEntered && <ResultLabel home={homeNum} away={awayNum} />}
          </View>

          <View style={styles.inputBlock}>
            <Text style={styles.teamShort}>{match.away_team.short_name}</Text>
            <ScoreInput value={awayScore} onChange={setAwayScore} disabled={isLocked} />
          </View>
        </View>

        {/* Points preview */}
        {scoresEntered && !isLocked && (
          <View style={styles.pointsPreview}>
            <Text style={styles.pointsPreviewText}>
              Correct result = 3 pts · Exact score = +5 pts · Correct GD = +2 pts
            </Text>
          </View>
        )}

        {/* Existing prediction info */}
        {existing && !isLocked && (
          <Text style={styles.editHint}>
            Updating your previous prediction:{' '}
            {existing.home_score ?? '?'} – {existing.away_score ?? '?'}
          </Text>
        )}

        {/* Scored result */}
        {existing?.status === 'scored' && (
          <View style={styles.scoredBlock}>
            <Text style={styles.scoredLabel}>Points earned</Text>
            <Text style={styles.scoredPoints}>{existing.points_total}</Text>
            <View style={styles.scoredBreakdown}>
              {existing.points_result > 0 && <Text style={styles.breakdownItem}>Result +{existing.points_result}</Text>}
              {existing.points_exact_score > 0 && <Text style={styles.breakdownItem}>Exact +{existing.points_exact_score}</Text>}
              {existing.points_goal_diff > 0 && <Text style={styles.breakdownItem}>Goal diff +{existing.points_goal_diff}</Text>}
            </View>
          </View>
        )}

        {/* Submit button */}
        {!isLocked && (
          <Pressable
            style={[styles.button, (saving || !scoresEntered) && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={saving || !scoresEntered}
          >
            {saving
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.buttonText}>
                  {existing ? 'Update prediction' : 'Save prediction'}
                </Text>}
          </Pressable>
        )}

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  muted: { opacity: 0.5 },
  roundLabel: { textAlign: 'center', fontSize: 13, opacity: 0.5, textTransform: 'capitalize', marginBottom: 16 },
  teamsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  teamName: { flex: 1, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  teamRight: { textAlign: 'center' },
  vsText: { fontSize: 14, opacity: 0.4, fontWeight: '600' },
  countdownBadge: {
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e0',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginBottom: 32,
  },
  countdownLocked: { borderColor: '#e53e3e', backgroundColor: '#fff5f5' },
  countdownText: { fontSize: 13, fontWeight: '600' },
  countdownTextLocked: { color: '#e53e3e' },
  inputsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  inputBlock: { flex: 1, alignItems: 'center', gap: 10 },
  teamShort: { fontSize: 15, fontWeight: '600', opacity: 0.7 },
  scoreInput: {
    width: 72,
    height: 72,
    borderWidth: 2,
    borderColor: '#2563eb',
    borderRadius: 12,
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
  },
  scoreInputDisabled: { borderColor: '#cbd5e0', color: '#718096' },
  inputSeparator: { alignItems: 'center', gap: 6 },
  dash: { fontSize: 28, fontWeight: '300', opacity: 0.3 },
  resultLabel: { fontSize: 12, fontWeight: '600', opacity: 0.65, textAlign: 'center' },
  pointsPreview: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
  },
  pointsPreviewText: { fontSize: 12, opacity: 0.6, textAlign: 'center' },
  editHint: { fontSize: 12, opacity: 0.5, textAlign: 'center', marginBottom: 16 },
  scoredBlock: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  scoredLabel: { fontSize: 12, opacity: 0.55, marginBottom: 4 },
  scoredPoints: { fontSize: 40, fontWeight: '800', color: '#2563eb' },
  scoredBreakdown: { flexDirection: 'row', gap: 10, marginTop: 8 },
  breakdownItem: { fontSize: 12, opacity: 0.6 },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
