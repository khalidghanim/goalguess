import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Colors, Radius } from '@/lib/theme';

interface Props {
  height?: number;
  width?: number | `${number}%`;
  borderRadius?: number;
  style?: object;
}

export function Skeleton({ height = 16, width = '100%', borderRadius = Radius.sm, style }: Props) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.bone,
        { height, width: width as any, borderRadius, opacity },
        style,
      ]}
    />
  );
}

export function SkeletonMatchCard() {
  return (
    <View style={styles.card}>
      <Skeleton height={11} width="40%" style={{ marginBottom: 14 }} />
      <View style={styles.teamsRow}>
        <View style={styles.teamSide}>
          <Skeleton height={36} width={36} borderRadius={18} />
          <Skeleton height={13} width={40} style={{ marginTop: 6 }} />
        </View>
        <Skeleton height={24} width={60} borderRadius={4} />
        <View style={[styles.teamSide, { alignItems: 'center' }]}>
          <Skeleton height={36} width={36} borderRadius={18} />
          <Skeleton height={13} width={40} style={{ marginTop: 6 }} />
        </View>
      </View>
    </View>
  );
}

export function SkeletonLeagueCard() {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Skeleton height={42} width={42} borderRadius={21} />
        <View style={{ flex: 1, marginLeft: 12, gap: 8 }}>
          <Skeleton height={16} width="60%" />
          <Skeleton height={12} width="40%" />
        </View>
      </View>
      <View style={[styles.row, { marginTop: 14, gap: 0 }]}>
        <Skeleton height={40} style={{ flex: 1, marginHorizontal: 4 }} />
        <Skeleton height={40} style={{ flex: 1, marginHorizontal: 4 }} />
        <Skeleton height={40} style={{ flex: 1, marginHorizontal: 4 }} />
      </View>
    </View>
  );
}

export function SkeletonPredictionCard() {
  return (
    <View style={styles.card}>
      <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 14 }]}>
        <Skeleton height={11} width="35%" />
        <Skeleton height={20} width={64} borderRadius={Radius.full} />
      </View>
      <View style={styles.teamsRow}>
        <View style={styles.teamSide}>
          <Skeleton height={32} width={32} borderRadius={16} />
          <Skeleton height={12} width={36} style={{ marginTop: 6 }} />
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Skeleton height={11} width={50} />
          <Skeleton height={20} width={72} borderRadius={4} />
        </View>
        <View style={[styles.teamSide, { alignItems: 'center' }]}>
          <Skeleton height={32} width={32} borderRadius={16} />
          <Skeleton height={12} width={36} style={{ marginTop: 6 }} />
        </View>
      </View>
    </View>
  );
}

export function SkeletonGroupRow() {
  return (
    <View style={[styles.row, { paddingVertical: 13, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: Colors.borderLight }]}>
      <Skeleton height={8} width={8} borderRadius={4} style={{ marginRight: 12 }} />
      <Skeleton height={20} width={20} borderRadius={10} style={{ marginRight: 8 }} />
      <Skeleton height={13} width={80} style={{ flex: 1 }} />
      {[1,2,3,4,5,6].map((k) => (
        <Skeleton key={k} height={13} width={22} style={{ marginLeft: 8 }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bone: {
    backgroundColor: Colors.border,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  teamsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  teamSide: { alignItems: 'center', width: 60 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
