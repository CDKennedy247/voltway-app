// Sign in / register: shown but deliberately disabled. Accounts would mean collecting
// personal data (email, name), which this build avoids so its privacy answers stay simple.
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { UserIcon } from '@/components/Icons';
import { colours, type } from '@/theme';

export default function AccountScreen() {
  return (
    <ScrollView contentContainerStyle={styles.wrap} testID="account-sheet">
      <View style={styles.iconCircle}>
        <UserIcon color={colours.text} size={32} />
      </View>
      <Text style={[type.title, { textAlign: 'center' }]}>Sign in or create an account</Text>
      <View style={styles.soon}>
        <Text style={styles.soonText}>COMING SOON</Text>
      </View>
      <Text style={[type.body, { textAlign: 'center' }]}>
        Soon you'll be able to keep your watched sizes on every device, track orders and book workshop slots.
      </Text>

      <View style={{ gap: 10, marginTop: 8, alignSelf: 'stretch' }} pointerEvents="none">
        <TextInput editable={false} placeholder="Email address" placeholderTextColor={colours.textMuted} style={styles.input} />
        <TextInput editable={false} placeholder="Password" placeholderTextColor={colours.textMuted} style={styles.input} secureTextEntry />
        <View style={[styles.button, styles.disabled]} accessibilityState={{ disabled: true }}>
          <Text style={styles.disabledText}>Sign in</Text>
        </View>
        <View style={[styles.button, styles.outline]} accessibilityState={{ disabled: true }}>
          <Text style={styles.disabledText}>Create an account</Text>
        </View>
      </View>

      <Text style={[type.caption, { textAlign: 'center' }]}>
        Until then, everything you do stays on this device. We don't ask for your name or email.
      </Text>
      <Pressable onPress={() => router.back()} style={styles.close}>
        <Text style={{ color: colours.text, fontWeight: '700', fontSize: 15 }}>Continue browsing</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 24, gap: 14, alignItems: 'center' },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colours.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  soon: { backgroundColor: colours.black, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4 },
  soonText: { color: colours.onBrand, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  input: {
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colours.border,
    backgroundColor: colours.surface,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colours.textMuted,
  },
  button: { height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  disabled: { backgroundColor: colours.surfaceRaised },
  outline: { borderWidth: 1, borderColor: colours.border },
  disabledText: { color: colours.textMuted, fontWeight: '800', fontSize: 16 },
  close: { paddingVertical: 14 },
});
