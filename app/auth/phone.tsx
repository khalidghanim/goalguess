import { useState, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { signInWithPhone } from '@/lib/auth';
import { Colors, Radius, Shadow } from '@/lib/theme';

const COUNTRY_CODES = [
  { code: '+20',  iso: 'EG', name: 'Egypt' },
  { code: '+1',   iso: 'US', name: 'United States / Canada' },
  { code: '+7',   iso: 'RU', name: 'Russia' },
  { code: '+27',  iso: 'ZA', name: 'South Africa' },
  { code: '+31',  iso: 'NL', name: 'Netherlands' },
  { code: '+33',  iso: 'FR', name: 'France' },
  { code: '+34',  iso: 'ES', name: 'Spain' },
  { code: '+39',  iso: 'IT', name: 'Italy' },
  { code: '+44',  iso: 'GB', name: 'United Kingdom' },
  { code: '+49',  iso: 'DE', name: 'Germany' },
  { code: '+52',  iso: 'MX', name: 'Mexico' },
  { code: '+54',  iso: 'AR', name: 'Argentina' },
  { code: '+55',  iso: 'BR', name: 'Brazil' },
  { code: '+61',  iso: 'AU', name: 'Australia' },
  { code: '+62',  iso: 'ID', name: 'Indonesia' },
  { code: '+63',  iso: 'PH', name: 'Philippines' },
  { code: '+81',  iso: 'JP', name: 'Japan' },
  { code: '+82',  iso: 'KR', name: 'South Korea' },
  { code: '+86',  iso: 'CN', name: 'China' },
  { code: '+90',  iso: 'TR', name: 'Turkey' },
  { code: '+91',  iso: 'IN', name: 'India' },
  { code: '+92',  iso: 'PK', name: 'Pakistan' },
  { code: '+212', iso: 'MA', name: 'Morocco' },
  { code: '+213', iso: 'DZ', name: 'Algeria' },
  { code: '+216', iso: 'TN', name: 'Tunisia' },
  { code: '+234', iso: 'NG', name: 'Nigeria' },
  { code: '+254', iso: 'KE', name: 'Kenya' },
  { code: '+966', iso: 'SA', name: 'Saudi Arabia' },
  { code: '+971', iso: 'AE', name: 'UAE' },
  { code: '+974', iso: 'QA', name: 'Qatar' },
] as const;

type CountryEntry = (typeof COUNTRY_CODES)[number];

function IsoFlag({ iso }: { iso: string }) {
  return (
    <View style={flagStyles.badge}>
      <Text style={flagStyles.text}>{iso}</Text>
    </View>
  );
}

const flagStyles = StyleSheet.create({
  badge: {
    width: 34,
    height: 24,
    borderRadius: 4,
    backgroundColor: Colors.borderLight,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
});

export default function PhoneScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [country, setCountry] = useState<CountryEntry>(COUNTRY_CODES[0]); // defaults to EG +20
  const [phone, setPhone] = useState('');
  const [search, setSearch] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const phoneRef = useRef<TextInput>(null);

  const filteredCodes = search.trim()
    ? COUNTRY_CODES.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.code.includes(search) ||
          c.iso.toLowerCase().includes(search.toLowerCase()),
      )
    : COUNTRY_CODES;

  const e164 = `${country.code}${phone.replace(/\D/g, '')}`;
  const isValid = /^\+\d{7,15}$/.test(e164);

  async function handleContinue() {
    if (!isValid) {
      Alert.alert('Invalid number', 'Enter a valid phone number including the area code.');
      return;
    }
    setIsLoading(true);
    const { error } = await signInWithPhone(e164);
    setIsLoading(false);
    if (error) {
      Alert.alert('Error', error);
      return;
    }
    router.push(`/auth/verify-phone?phone=${encodeURIComponent(e164)}`);
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={[styles.inner, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </Pressable>

        <View style={styles.iconWrap}>
          <Ionicons name="phone-portrait-outline" size={36} color={Colors.primary} />
        </View>

        <Text style={styles.title}>Your phone number</Text>
        <Text style={styles.subtitle}>
          We'll send you a 6-digit verification code via SMS
        </Text>

        {/* Phone input row */}
        <View style={styles.inputRow}>
          <Pressable style={styles.codeBtn} onPress={() => setPickerOpen(true)}>
            <IsoFlag iso={country.iso} />
            <Text style={styles.codeBtnCode}>{country.code}</Text>
            <Ionicons name="chevron-down" size={14} color={Colors.textMuted} />
          </Pressable>

          <TextInput
            ref={phoneRef}
            style={styles.phoneInput}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="Phone number"
            placeholderTextColor={Colors.textMuted}
            autoComplete="tel"
            autoFocus
          />
        </View>

        <Text style={styles.hint}>
          Enter your number without the country code — e.g. 1012345678 for Egypt
        </Text>

        <Pressable
          style={[styles.button, (!isValid || isLoading) && styles.buttonDisabled]}
          onPress={handleContinue}
          disabled={!isValid || isLoading}
        >
          {isLoading
            ? <ActivityIndicator color="#fff" />
            : (
              <View style={styles.buttonInner}>
                <Text style={styles.buttonText}>Send code</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </View>
            )}
        </Pressable>
      </View>

      {/* Country picker modal */}
      <Modal
        visible={pickerOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select country</Text>
            <Pressable onPress={() => setPickerOpen(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </Pressable>
          </View>

          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color={Colors.textMuted} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search country or code…"
              placeholderTextColor={Colors.textMuted}
              autoFocus
              clearButtonMode="while-editing"
            />
          </View>

          <FlatList
            data={filteredCodes}
            keyExtractor={(item) => item.iso}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isActive = item.iso === country.iso;
              return (
                <Pressable
                  style={({ pressed }) => [
                    styles.codeRow,
                    pressed && { backgroundColor: Colors.borderLight },
                    isActive && styles.codeRowActive,
                  ]}
                  onPress={() => {
                    setCountry(item);
                    setSearch('');
                    setPickerOpen(false);
                    setTimeout(() => phoneRef.current?.focus(), 300);
                  }}
                >
                  <IsoFlag iso={item.iso} />
                  <Text style={styles.codeRowName}>{item.name}</Text>
                  <Text style={styles.codeRowCode}>{item.code}</Text>
                  {isActive && <Ionicons name="checkmark" size={18} color={Colors.primary} />}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  inner: { flex: 1, paddingHorizontal: 24 },

  back: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },

  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },

  title: { fontSize: 26, fontWeight: '800', color: Colors.text, marginBottom: 8 },
  subtitle: { fontSize: 15, color: Colors.textMuted, lineHeight: 22, marginBottom: 32 },

  inputRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },

  codeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 14,
    ...Shadow.sm,
  },
  codeBtnCode: { fontSize: 15, fontWeight: '700', color: Colors.text },

  phoneInput: {
    flex: 1,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 17,
    color: Colors.text,
    ...Shadow.sm,
  },

  hint: { fontSize: 12, color: Colors.textMuted, marginBottom: 28, lineHeight: 18 },

  button: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.4 },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  modal: { flex: 1, backgroundColor: Colors.bg },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: Colors.text },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    ...Shadow.sm,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: Colors.text },

  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  codeRowActive: { backgroundColor: Colors.primaryLight },
  codeRowName: { flex: 1, fontSize: 15, color: Colors.text, fontWeight: '500' },
  codeRowCode: { fontSize: 14, color: Colors.textMuted, fontWeight: '600' },
});
