import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useLeagueByCode, useJoinLeague } from '@/hooks/useLeagues';
import { useSession } from '@/hooks/useSession';

export default function JoinLeagueScreen() {
  const router = useRouter();
  const { code: deepLinkCode } = useLocalSearchParams<{ code?: string }>();
  const { user } = useSession();

  const [code, setCode] = useState(deepLinkCode ?? '');
  const { data: league, isFetching } = useLeagueByCode(code);
  const { mutateAsync: join, isPending } = useJoinLeague();

  // Pre-fill from deep link
  useEffect(() => {
    if (deepLinkCode) setCode(deepLinkCode.toUpperCase());
  }, [deepLinkCode]);

  async function handleJoin() {
    if (!league) return;
    try {
      await join(league.id);
      Alert.alert('Joined!', `You're now in "${league.name}".`, [
        { text: 'Open league', onPress: () => router.replace(`/league/${league.id}`) },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to join league.';
      if (msg.includes('duplicate') || msg.includes('unique')) {
        Alert.alert('Already a member', `You're already in "${league.name}".`, [
          { text: 'Open', onPress: () => router.replace(`/league/${league.id}`) },
        ]);
      } else {
        Alert.alert('Error', msg);
      }
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.container}>
        <Text style={styles.title}>Join a league</Text>
        <Text style={styles.subtitle}>Enter the 6-character code from your friend.</Text>

        <TextInput
          style={styles.codeInput}
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
          placeholder="ABC123"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={6}
          keyboardType="default"
          autoFocus={!deepLinkCode}
        />

        {/* League preview */}
        {code.length === 6 && (
          <View style={styles.preview}>
            {isFetching ? (
              <ActivityIndicator />
            ) : league ? (
              <>
                <Text style={styles.previewName}>{league.name}</Text>
                <Text style={styles.previewMeta}>
                  {league.is_public ? 'Public league' : 'Private league'}
                </Text>
              </>
            ) : (
              <Text style={styles.previewNotFound}>No league found for this code.</Text>
            )}
          </View>
        )}

        <Pressable
          style={[styles.button, (!league || isPending) && styles.buttonDisabled]}
          onPress={handleJoin}
          disabled={!league || isPending}
        >
          {isPending
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>Join league</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 6 },
  subtitle: { fontSize: 14, opacity: 0.55, marginBottom: 32, lineHeight: 20 },
  codeInput: {
    borderWidth: 2,
    borderColor: '#2563eb',
    borderRadius: 12,
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 8,
    paddingVertical: 16,
    marginBottom: 20,
  },
  preview: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    marginBottom: 28,
    minHeight: 60,
    justifyContent: 'center',
  },
  previewName: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  previewMeta: { fontSize: 13, opacity: 0.55 },
  previewNotFound: { fontSize: 14, opacity: 0.45 },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
