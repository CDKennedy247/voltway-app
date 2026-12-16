// Local "back in stock" notifications. No remote push and no push token:
// the restock is simulated on-device so the demo works in Expo Go for free.
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { COLOURS, type Product, variantKey } from '@/data/products';
import { track } from '@/lib/analytics';
import { scheduleRestock, type StockAlert } from '@/lib/store';

export const DEMO_DELAY_SECONDS = 10;
export const CAMPAIGN = 'back_in_stock';

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

Notifications.setNotificationHandler({
  // Show the banner even when the app is open, so the demo is visible either way.
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Web preview only (used by the automated QA run): the browser has no OS prompt, so tests
// inject the permission state. Never read on iOS or Android.
type QaHooks = {
  __qaPermission?: PermissionStatus;
  __qaPromptResult?: PermissionStatus;
};
const qa = globalThis as unknown as QaHooks;

export async function getPermissionStatus(): Promise<PermissionStatus> {
  if (Platform.OS === 'web') return qa.__qaPermission ?? 'denied';
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  // Android 13+ reports "denied" before the app has ever asked. If the OS will still show
  // the prompt, treat it as undetermined so the user gets the primer, not the Settings card.
  if (status !== 'granted' && canAskAgain) return 'undetermined';
  return status as PermissionStatus;
}

/** Android 8+ needs a channel before anything shows; Android 13+ needs one before the prompt can appear. */
async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('stock', {
      name: 'Back in stock',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

/** Shows the real iOS / Android prompt. Only ever called after the primer's "Turn on alerts". */
export async function requestPermission(): Promise<PermissionStatus> {
  await ensureAndroidChannel();
  if (Platform.OS === 'web') {
    const result = qa.__qaPromptResult ?? 'denied';
    qa.__qaPermission = result;
    track('push_permission_result', { status: result });
    return result;
  }
  const { status } = await Notifications.requestPermissionsAsync();
  track('push_permission_result', { status });
  return status as PermissionStatus;
}

/** Path inside the app; the same route that voltway://product/{id}?size=&colour= resolves to. */
export function productPath(productId: string, size: string, colour: string, source?: string): string {
  const q = `size=${encodeURIComponent(size)}&colour=${encodeURIComponent(colour)}`;
  return `/product/${productId}?${q}${source ? `&source=${source}` : ''}`;
}

/** The deep link as the OS sees it: voltway://… in a store build, exp://…/--/… in Expo Go. */
export function deepLinkFor(productId: string, size: string, colour: string): string {
  return Linking.createURL(`product/${productId}`, {
    queryParams: { size, colour },
  });
}

/** Rejects if a native call hangs, so a stuck schedule is logged instead of silently stalling the flow. */
function withTimeout<T>(p: Promise<T>, step: string, ms = 5000): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`${step} timed out after ${ms} ms`)), ms)),
  ]);
}

/** Returns false if the OS refused to schedule, so the caller can fall back to the in-app badge. */
export async function scheduleBackInStock(alert: StockAlert, product: Product): Promise<boolean> {
  // "this colour" restocks the exact variant. "any colour" restocks whichever colour
  // comes back first, which we simulate as a different colour to show the value of flexibility.
  const restockColour =
    alert.colourPreference === 'this_colour'
      ? alert.colour
      : (product.colours.find((c) => c !== alert.colour) ?? alert.colour);

  try {
    scheduleRestock(variantKey(product.id, restockColour, alert.size), Date.now() + (DEMO_DELAY_SECONDS - 1) * 1000);
    const colourName = COLOURS[restockColour].name;
    // also covers users who granted permission in an earlier session
    await withTimeout(ensureAndroidChannel(), 'channel');
    if (Platform.OS !== 'web')
      await withTimeout(Notifications.scheduleNotificationAsync({
        content: {
          title: `Your size is back: ${product.name.replace('Voltway ', '')} in ${alert.size}`,
          body: `Size ${alert.size} in ${colourName} has just landed. Tap to see it before it goes again.`,
          data: {
            url: productPath(product.id, alert.size, restockColour, 'notification'),
            item_id: product.id,
            size: alert.size,
            colour: restockColour,
            campaign: CAMPAIGN,
            alert_id: alert.id,
            colour_preference: alert.colourPreference,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: DEMO_DELAY_SECONDS,
          // Android: the channel belongs on the trigger, not the content.
          ...(Platform.OS === 'android' ? { channelId: 'stock' } : {}),
        },
      }), 'schedule');
  } catch (e) {
    // Visible in the event log, so a failed schedule is never silent.
    track('notification_schedule_failed', {
      item_id: product.id,
      platform_error: String((e as Error)?.message ?? e).slice(0, 140),
    });
    return false;
  }

  track('notification_scheduled', {
    item_id: product.id,
    size: alert.size,
    colour: restockColour,
    colour_preference: alert.colourPreference,
    campaign: CAMPAIGN,
    delay_seconds: DEMO_DELAY_SECONDS,
    deep_link: deepLinkFor(product.id, alert.size, restockColour),
  });
  return true;
}
