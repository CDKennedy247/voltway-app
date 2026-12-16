import * as Notifications from 'expo-notifications';
import { DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import BrandSplash from '@/components/BrandSplash';
import { AccountButton } from '@/components/HeaderBits';
import { initAnalytics, track, trackFirst } from '@/lib/analytics';
import '@/lib/notifications'; // registers the foreground notification handler
import { initStore, markNotified } from '@/lib/store';
import { colours } from '@/theme';

// Captured once at launch, before we clear it, so app_opened can report the launch source.
// (Native only: the web preview has no notification centre.)
const isNative = Platform.OS !== 'web';
const launchResponse = isNative ? Notifications.getLastNotificationResponse() : null;

// Deep links and notification taps land on a product with the tabs underneath, so Back works.
export const unstable_settings = { initialRouteName: '(tabs)' };

// Skip the brand splash when a notification tap opened the app: take them straight to the bike.
// (The web-only flag lets the automated QA run skip it too.)
const skipSplash =
  launchResponse != null ||
  (Platform.OS === 'web' && (globalThis as unknown as { __qaSkipSplash?: boolean }).__qaSkipSplash === true);

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colours.bg,
    card: colours.bg,
    text: colours.text,
    border: colours.border,
    primary: colours.bloodRedBright,
  },
};

/**
 * Routes a tapped notification to the exact product and variant.
 * Covers all three states: app in foreground, in background, and killed (cold start).
 */
function useNotificationRouting() {
  const handled = useRef(new Set<string>());

  useEffect(() => {
    function open(response: Notifications.NotificationResponse, coldStart: boolean) {
      const n = response.notification;
      const key = `${n.request.identifier}:${n.date}`;
      if (handled.current.has(key)) return;
      handled.current.add(key);

      const data = n.request.content.data as Record<string, string | undefined>;
      track('notification_opened', {
        item_id: data.item_id,
        size: data.size,
        colour: data.colour,
        campaign: data.campaign,
        colour_preference: data.colour_preference,
        cold_start: coldStart,
      });
      if (data.alert_id) markNotified(data.alert_id);
      // Clear it so a later relaunch doesn't route to the same product again.
      if (isNative) Notifications.clearLastNotificationResponse();
      if (typeof data.url === 'string') router.push(data.url as never);
    }

    // Cold start: the app was launched by tapping the notification.
    if (!isNative) return;
    if (launchResponse) open(launchResponse, true);

    // Warm: app was open or in the background.
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r, false));
    return () => sub.remove();
  }, []);
}

export default function RootLayout() {
  useNotificationRouting();
  const [splash, setSplash] = useState(!skipSplash);

  useEffect(() => {
    (async () => {
      const initialUrl = await Linking.getInitialURL();
      const isDeepLink = !!initialUrl && initialUrl.includes('/product/');
      trackFirst('app_opened', {
        launch_source: launchResponse ? 'notification' : isDeepLink ? 'deep_link' : 'direct',
      });
      await Promise.all([initAnalytics(), initStore()]);
    })();
  }, []);

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colours.bg },
          headerTintColor: colours.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colours.bg },
          headerBackTitle: 'Back',
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" options={{ title: '', headerRight: () => <AccountButton /> }} />
        <Stack.Screen name="debug" options={{ title: 'Event log', presentation: 'modal' }} />
        <Stack.Screen name="account" options={{ title: 'Your account', presentation: 'modal' }} />
      </Stack>
      {splash && <BrandSplash onDone={() => setSplash(false)} />}
    </ThemeProvider>
  );
}
