import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/hooks/useSession';
import { useProfile } from '@/hooks/useProfile';
import { Colors, Radius } from '@/lib/theme';

const DRAWER_WIDTH = 280;
const ANIM_DURATION = 220;

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface DrawerItemProps {
  icon: IoniconsName;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}

function DrawerItem({ icon, label, onPress, destructive }: DrawerItemProps) {
  const color = destructive ? Colors.live : Colors.text;
  return (
    <Pressable
      style={styles.item}
      onPress={onPress}
      accessibilityRole="menuitem"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[styles.itemLabel, destructive && styles.itemLabelDestructive]}>
        {label}
      </Text>
    </Pressable>
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function DrawerMenu({ open, onClose }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useSession();
  const { data: profile } = useProfile();

  const [modalVisible, setModalVisible] = useState(false);
  const translateX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  const displayName =
    profile?.display_name ||
    user?.email?.split('@')[0] ||
    user?.phone ||
    'Player';

  const initials = displayName.slice(0, 2).toUpperCase();
  const identifier = user?.email ?? user?.phone ?? '';
  const isAdmin = user?.email === 'k.e.ghanim@gmail.com';

  useEffect(() => {
    if (open) {
      setModalVisible(true);
      Animated.parallel([
        Animated.timing(translateX, { toValue: 0, duration: ANIM_DURATION, useNativeDriver: true }),
        Animated.timing(backdropOpacity, { toValue: 1, duration: ANIM_DURATION, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, { toValue: -DRAWER_WIDTH, duration: ANIM_DURATION, useNativeDriver: true }),
        Animated.timing(backdropOpacity, { toValue: 0, duration: ANIM_DURATION, useNativeDriver: true }),
      ]).start(() => setModalVisible(false));
    }
  }, [open, translateX, backdropOpacity]);

  function navigate(path: string) {
    onClose();
    setTimeout(() => router.push(path as any), 50);
  }

  async function handleLogout() {
    onClose();
    await supabase.auth.signOut();
  }

  return (
    <Modal visible={modalVisible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdropOpacity }]}
          pointerEvents="none"
        />
      </Pressable>

      <Animated.View
        style={[
          styles.drawer,
          {
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 16,
          },
          { transform: [{ translateX }] },
        ]}
        onStartShouldSetResponder={() => true}
      >
        {/* User info */}
        <View style={styles.userSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarInitials}>{initials}</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName} numberOfLines={1}>{displayName}</Text>
            <Text style={styles.userEmail} numberOfLines={1}>{identifier}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <DrawerItem icon="grid-outline"        label="Group Standings"   onPress={() => navigate('/(tabs)/groups')} />
        <DrawerItem icon="git-branch-outline"  label="Knockout Bracket"  onPress={() => navigate('/(tabs)/bracket')} />

        <View style={styles.divider} />

        <DrawerItem icon="person-circle-outline" label="My Profile"    onPress={() => navigate('/profile')} />
        {isAdmin && (
          <DrawerItem icon="settings-outline"  label="Admin Panel"     onPress={() => navigate('/admin')} />
        )}
        <DrawerItem icon="log-out-outline"     label="Log Out"         onPress={handleLogout} destructive />
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: DRAWER_WIDTH,
    backgroundColor: Colors.card,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 16,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 16, fontWeight: '700', color: Colors.text },
  userEmail: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },

  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 8, marginHorizontal: 20 },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  itemLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  itemLabelDestructive: { color: Colors.live },
});
