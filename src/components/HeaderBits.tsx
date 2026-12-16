import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { UserIcon } from '@/components/Icons';
import { colours } from '@/theme';

/** Wordmark for the header. Long-press opens the hidden event log. */
export function HeaderLogo() {
  return (
    <Pressable onLongPress={() => router.push('/debug')} delayLongPress={600} hitSlop={10} accessibilityLabel="Voltway">
      <Text style={{ fontSize: 18, fontWeight: '900', letterSpacing: 5, color: colours.text }}>
        VOLT<Text style={{ color: colours.bloodRedBright }}>WAY</Text>
      </Text>
    </Pressable>
  );
}

/** Top-right sign in / register entry point (feature not live yet). */
export function AccountButton() {
  return (
    <Pressable
      onPress={() => router.push('/account')}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="Sign in or register"
      testID="account-button"
      style={{ paddingHorizontal: 12 }}
    >
      <UserIcon color={colours.text} size={24} />
    </Pressable>
  );
}
