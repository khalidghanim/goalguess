import { useState, useRef, useEffect, useCallback } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { verifyPhoneOtp, signInWithPhone } from '@/lib/auth';
import { Colors, Radius, Shadow } from '@/lib/theme';

const CODE_LENGTH = 6;
const RESEND_COOLDOWN = 60; // seconds

export default function VerifyPhoneScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { phone } = useLocalSearchParams<{ phone: string }>();

  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);

  const inputRefs = useRef<Array<TextInput | null>>(Array(CODE_LENGTH).fill(null));

  // Countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const code = digits.join('');

  const handleVerify = useCallback(async (codeToVerify: string) => {
    if (codeToVerify.length !== CODE_LENGTH || !phone) return;
    setIsVerifying(true);
    const { error } = await verifyPhoneOtp(phone, codeToVerify);
    setIsVerifying(false);
    if (error) {
      Alert.alert('Wrong code', 'The code you entered is incorrect or has expired. Try again.');
      setDigits(Array(CODE_LENGTH).fill(''));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
      return;
    }
    router.replace('/(tabs)/');
  }, [phone, router]);

  function handleDigitChange(index: number, value: string) {
    // Handle paste: if value is 6+ chars, fill all boxes
    const stripped = value.replace(/\D/g, '');
    if (stripped.length >= CODE_LENGTH) {
      const filled = stripped.slice(0, CODE_LENGTH).split('');
      setDigits(filled);
      inputRefs.current[CODE_LENGTH - 1]?.focus();
      handleVerify(filled.join(''));
      return;
    }

    const char = stripped.slice(-1);
    const next = [...digits];
    next[index] = char;
    setDigits(next);

    if (char && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    const newCode = next.join('');
    if (newCode.length === CODE_LENGTH) {
      handleVerify(newCode);
    }
  }

  function handleKeyPress(index: number, key: string) {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  }

  async function handleResend() {
    if (!phone || cooldown > 0) return;
    setIsResending(true);
    const { error } = await signInWithPhone(phone);
    setIsResending(false);
    if (error) {
      Alert.alert('Error', error);
      return;
    }
    setDigits(Array(CODE_LENGTH).fill(''));
    setCooldown(RESEND_COOLDOWN);
    setTimeout(() => inputRefs.current[0]?.focus(), 50);
  }

  const maskedPhone = phone
    ? phone.replace(/(\+\d{1,3})(\d+)(\d{3})/, (_, cc, mid, last) =>
        `${cc} ${'•'.repeat(mid.length)} ${last}`)
    : '';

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
          <Text style={styles.iconEmoji}>🔐</Text>
        </View>

        <Text style={styles.title}>Enter the code</Text>
        <Text style={styles.subtitle}>
          We sent a 6-digit code to{'\n'}
          <Text style={styles.phoneHighlight}>{maskedPhone || phone}</Text>
        </Text>

        {/* 6-digit input boxes */}
        <View style={styles.codeRow}>
          {digits.map((digit, i) => (
            <TextInput
              key={i}
              ref={(el) => { inputRefs.current[i] = el; }}
              style={[
                styles.digitBox,
                digit ? styles.digitBoxFilled : null,
                i === digits.findIndex((d) => !d) && styles.digitBoxActive,
              ]}
              value={digit}
              onChangeText={(v) => handleDigitChange(i, v)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(i, nativeEvent.key)}
              keyboardType="number-pad"
              maxLength={CODE_LENGTH}
              selectTextOnFocus
              autoFocus={i === 0}
              editable={!isVerifying}
              textContentType="oneTimeCode"
              autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
              caretHidden
            />
          ))}
        </View>

        {/* Loading indicator while verifying */}
        {isVerifying && (
          <View style={styles.verifyingRow}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.verifyingText}>Verifying…</Text>
          </View>
        )}

        {/* Resend */}
        <View style={styles.resendRow}>
          <Text style={styles.resendLabel}>Didn't receive it? </Text>
          {cooldown > 0 ? (
            <Text style={styles.resendCooldown}>Resend in {cooldown}s</Text>
          ) : (
            <Pressable onPress={handleResend} disabled={isResending}>
              {isResending
                ? <ActivityIndicator size="small" color={Colors.primary} />
                : <Text style={styles.resendBtn}>Resend code</Text>}
            </Pressable>
          )}
        </View>

        <View style={styles.noteCard}>
          <Ionicons name="shield-checkmark-outline" size={16} color={Colors.primary} />
          <Text style={styles.noteText}>
            The code was sent via SMS to your phone number. It expires in 10 minutes.
          </Text>
        </View>
      </View>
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
  iconEmoji: { fontSize: 36 },

  title: { fontSize: 26, fontWeight: '800', color: Colors.text, marginBottom: 8 },
  subtitle: { fontSize: 15, color: Colors.textMuted, lineHeight: 24, marginBottom: 36 },
  phoneHighlight: { fontWeight: '700', color: Colors.text },

  // Code boxes
  codeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 28,
  },
  digitBox: {
    flex: 1,
    aspectRatio: 0.85,
    borderWidth: 2,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
    ...Shadow.sm,
  },
  digitBoxFilled: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  digitBoxActive: {
    borderColor: Colors.primary,
  },

  verifyingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  verifyingText: { fontSize: 14, color: Colors.textSecondary },

  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
  },
  resendLabel: { fontSize: 14, color: Colors.textMuted },
  resendCooldown: { fontSize: 14, color: Colors.textMuted, fontWeight: '600' },
  resendBtn: { fontSize: 14, color: Colors.primary, fontWeight: '700' },

  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
