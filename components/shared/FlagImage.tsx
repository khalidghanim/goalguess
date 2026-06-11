import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { getFlagUrl } from '@/lib/flags';
import { Colors } from '@/lib/theme';

interface Props {
  code: string;
  size?: number;
}

export function FlagImage({ code, size = 40 }: Props) {
  const [errored, setErrored] = useState(false);
  const width = size * 1.4;
  const height = size;
  const borderRadius = size * 0.1;

  // Use larger source image so it looks crisp at bigger display sizes
  const uri = errored ? null : getFlagUrl(code, size > 32 ? 80 : 40);

  if (errored || !uri) {
    // Fallback: show the 3-letter code abbreviation in a grey box
    const short = code.length > 3 ? code.slice(0, 3) : code;
    return (
      <View style={[styles.container, styles.fallback, { width, height, borderRadius }]}>
        <Text style={[styles.fallbackText, { fontSize: size * 0.28 }]}>{short}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { width, height, borderRadius }]}>
      <Image
        source={{ uri }}
        style={{ width, height, borderRadius }}
        resizeMode="cover"
        onError={() => setErrored(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: Colors.borderLight,
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.border,
  },
  fallbackText: {
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
});
