import { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/hooks/useSession';
import { useProfile, useInvalidateProfile } from '@/hooks/useProfile';
import { useMyPredictions } from '@/hooks/usePredictions';
import { useMyLeagues } from '@/hooks/useLeagues';
import { Colors, Gradients, Radius, Shadow } from '@/lib/theme';

function StatPill({ value, label, accent }: { value: string | number; label: string; accent?: boolean }) {
  return (
    <View style={styles.statPill}>
      <Text style={[styles.statPillValue, accent && { color: Colors.primary }]}>{value}</Text>
      <Text style={styles.statPillLabel}>{label}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const { user } = useSession();
  const { data: profile, isLoading: profileLoading } = useProfile();
  const invalidateProfile = useInvalidateProfile();
  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: predictions } = useMyPredictions();
  const { data: leagues } = useMyLeagues();

  // Sync local input when profile loads
  useEffect(() => {
    if (profile?.display_name) setDisplayName(profile.display_name);
  }, [profile?.display_name]);

  const totalPoints = (predictions ?? []).filter((p) => p.status === 'scored').reduce((s, p) => s + p.points_total, 0);
  const scoredCount = (predictions ?? []).filter((p) => p.status === 'scored').length;
  const leagueCount = leagues?.length ?? 0;

  const identifier = user?.email ?? user?.phone ?? '';
  const initials = displayName
    ? displayName.slice(0, 2).toUpperCase()
    : identifier.replace(/^\+/, '').slice(0, 2).toUpperCase() || '?';

  async function handleSave() {
    if (!user) return;
    if (!displayName.trim()) {
      Alert.alert('Invalid', 'Display name cannot be empty.');
      return;
    }
    setSaving(true);
    const { error } = await (supabase as any)
      .from('profiles')
      .upsert({ id: user.id, display_name: displayName.trim() }, { onConflict: 'id' });
    setSaving(false);
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      await invalidateProfile(); // updates drawer immediately
      Alert.alert('Saved', 'Profile updated.');
    }
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header gradient band */}
      <LinearGradient colors={Gradients.hero} style={styles.headerBand}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarInitials}>{initials}</Text>
        </View>
        <Text style={styles.headerName} numberOfLines={1}>
          {displayName || user?.email?.split('@')[0] || user?.phone || 'Player'}
        </Text>
        <Text style={styles.headerEmail}>{user?.email ?? user?.phone ?? ''}</Text>
      </LinearGradient>

      {/* Stats strip */}
      <View style={styles.statsStrip}>
        <StatPill value={totalPoints} label="Total Pts" accent />
        <View style={styles.statsDivider} />
        <StatPill value={predictions?.length ?? 0} label="Predictions" />
        <View style={styles.statsDivider} />
        <StatPill value={scoredCount} label="Scored" />
        <View style={styles.statsDivider} />
        <StatPill value={leagueCount} label="Leagues" />
      </View>

      {/* Display name */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>DISPLAY NAME</Text>
        <View style={styles.card}>
          {profileLoading ? (
            <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 4 }} />
          ) : (
            <TextInput
              style={styles.input}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Enter display name"
              placeholderTextColor={Colors.textMuted}
              maxLength={30}
              returnKeyType="done"
            />
          )}
        </View>
      </View>

      {/* Email / Phone */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{user?.email ? 'EMAIL' : 'PHONE'}</Text>
        <View style={styles.card}>
          <Text style={styles.fieldValue}>{user?.email ?? user?.phone ?? '—'}</Text>
        </View>
      </View>

      {/* Save */}
      <Pressable
        style={({ pressed }) => [styles.saveBtn, (saving || profileLoading) && styles.saveBtnDisabled, pressed && { opacity: 0.85 }]}
        onPress={handleSave}
        disabled={saving || profileLoading}
      >
        {saving ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <>
            <Ionicons name="checkmark" size={18} color="#fff" />
            <Text style={styles.saveBtnText}>Save Changes</Text>
          </>
        )}
      </Pressable>

      {/* Member since */}
      {user?.created_at && (
        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={14} color={Colors.textMuted} />
          <Text style={styles.metaText}>
            Member since {new Date(user.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.bg },
  container: { paddingBottom: 40 },

  headerBand: {
    alignItems: 'center',
    paddingTop: 36,
    paddingBottom: 32,
    paddingHorizontal: 24,
  },
  avatarCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarInitials: { fontSize: 30, fontWeight: '900', color: '#FFFFFF' },
  headerName: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', marginBottom: 4 },
  headerEmail: { fontSize: 13, color: 'rgba(255,255,255,0.65)', fontWeight: '500' },

  statsStrip: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    marginHorizontal: 16,
    marginTop: -16,
    borderRadius: Radius.lg,
    paddingVertical: 16,
    ...Shadow.md,
  },
  statPill: { flex: 1, alignItems: 'center' },
  statPillValue: { fontSize: 22, fontWeight: '900', color: Colors.text, letterSpacing: -0.5 },
  statPillLabel: { fontSize: 10, color: Colors.textMuted, marginTop: 3, fontWeight: '600' },
  statsDivider: { width: 1, backgroundColor: Colors.border, marginVertical: 4 },

  section: { paddingHorizontal: 16, paddingTop: 20 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    ...Shadow.sm,
  },
  input: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500',
  },
  fieldValue: { fontSize: 15, color: Colors.text, fontWeight: '500' },

  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 15,
    marginHorizontal: 16,
    marginTop: 24,
    ...Shadow.lg,
  },
  saveBtnDisabled: { opacity: 0.45 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
    marginTop: 20,
  },
  metaText: { fontSize: 12, color: Colors.textMuted },
});
