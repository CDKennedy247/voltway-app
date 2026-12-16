// In-app brand splash shown on launch, then fades to the Bikes home screen.
// (Expo Go can't show a custom native splash, so this sits over the app for ~2 s.
// In a store build the native splash in app.json shows first and hands off to this.)
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import BikeArt from '@/components/BikeArt';
import { colours } from '@/theme';

type Props = { onDone: () => void };

export default function BrandSplash({ onDone }: Props) {
  const overlay = useRef(new Animated.Value(1)).current;
  const ride = useRef(new Animated.Value(0)).current;
  const copy = useRef(new Animated.Value(0)).current;
  const finished = useRef(false);

  function finish() {
    if (finished.current) return;
    finished.current = true;
    Animated.timing(overlay, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => onDone());
  }

  useEffect(() => {
    Animated.sequence([
      Animated.timing(ride, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(copy, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
    const t = setTimeout(finish, 2200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, { opacity: overlay }]} testID="brand-splash">
      <Pressable style={styles.fill} onPress={finish} accessibilityLabel="Skip intro">
        <Text style={styles.logo}>
          VOLT<Text style={{ color: colours.bloodRedBright }}>WAY</Text>
        </Text>

        <Animated.View
          style={{
            width: '100%',
            opacity: ride,
            transform: [{ translateX: ride.interpolate({ inputRange: [0, 1], outputRange: [-80, 0] }) }],
          }}
        >
          <BikeArt style="road" colour="blood-red" rider height={260} />
        </Animated.View>

        <Animated.View style={{ opacity: copy, alignItems: 'center' }}>
          <Text style={styles.strap}>Find your Voltway.</Text>
          <View style={styles.rule} />
          <Text style={styles.sub}>Electric bikes, designed in London.</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colours.bg, zIndex: 100 },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 18 },
  logo: { fontSize: 28, fontWeight: '900', letterSpacing: 8, color: colours.text },
  strap: { fontSize: 30, fontWeight: '800', color: colours.text, letterSpacing: -0.5 },
  rule: { width: 48, height: 3, backgroundColor: colours.bloodRedBright, marginVertical: 12 },
  sub: { fontSize: 15, color: colours.textMuted, letterSpacing: 0.3 },
});
