import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  InteractionManager,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useCreateLeague } from '@/hooks/useLeagues';

export default function CreateLeagueScreen() {
  const router = useRouter();
  const { mutateAsync: create, isPending } = useCreateLeague();
  const [name, setName] = useState('');
  const [isPublic, setIsPublic] = useState(false);

  async function handleCreate() {
    const trimmed = name.trim();
    if (trimmed.length < 3) {
      Alert.alert('Name too short', 'League name must be at least 3 characters.');
      return;
    }
    try {
      const league = await create({ name: trimmed, isPublic });
      Alert.alert(
        'League created! 🎉',
        `Share this code with friends:\n\n${league.join_code}`,
        [{
          text: 'Open league',
          onPress: () => {
            InteractionManager.runAfterInteractions(() => {
              router.replace(`/league/${league.id}`);
            });
          },
        }],
      );
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to create league.');
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create a league</Text>
        <Text style={styles.subtitle}>Invite friends with a 6-character join code.</Text>

        <View style={styles.field}>
          <Text style={styles.label}>League name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Office World Cup 2026"
            autoFocus
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={handleCreate}
          />
          <Text style={styles.charCount}>{name.length}/40</Text>
        </View>

        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.toggleLabel}>Public league</Text>
            <Text style={styles.toggleHint}>Anyone can find and join via browse</Text>
          </View>
          <Switch value={isPublic} onValueChange={setIsPublic} />
        </View>

        <Pressable
          style={[styles.button, (isPending || name.trim().length < 3) && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={isPending || name.trim().length < 3}
        >
          {isPending
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>Create league</Text>}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24 },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 6 },
  subtitle: { fontSize: 14, opacity: 0.55, marginBottom: 32, lineHeight: 20 },
  field: { marginBottom: 24 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8, opacity: 0.7 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  charCount: { fontSize: 11, opacity: 0.35, textAlign: 'right', marginTop: 4 },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 16,
    marginBottom: 32,
  },
  toggleLabel: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  toggleHint: { fontSize: 12, opacity: 0.5 },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
