import * as Notifications from 'expo-notifications';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { FlatList, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { clearEvents, getDeviceId, getEvents, getSessionId, subscribe, type TrackedEvent } from '@/lib/analytics';
import { deepLinkFor, getPermissionStatus, type PermissionStatus } from '@/lib/notifications';
import { resetDemo, useStore } from '@/lib/store';
import { colours, type } from '@/theme';

export default function DebugScreen() {
  const insets = useSafeAreaInsets();
  const events = useSyncExternalStore(subscribe, getEvents);
  const deviceId = useSyncExternalStore(subscribe, getDeviceId);
  const { primer, alerts } = useStore();
  const [permission, setPermission] = useState<PermissionStatus | '…'>('…');

  useEffect(() => {
    getPermissionStatus().then(setPermission);
  }, [events.length]);

  async function reset() {
    if (Platform.OS !== 'web') await Notifications.cancelAllScheduledNotificationsAsync();
    await resetDemo();
    await clearEvents();
  }

  return (
    <FlatList
      data={events}
      keyExtractor={(e) => e.id}
      contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
      ListHeaderComponent={
        <View style={{ marginBottom: 12 }}>
          <View style={styles.panel}>
            <Row k="Anonymous device ID" v={deviceId} />
            <Row k="Session" v={getSessionId()} />
            <Row k="Notification permission" v={permission} />
            <Row k="Primer shown / dismissed" v={`${primer.shownCount} / ${primer.dismissedCount} (max 2 shows)`} />
            <Row k="Stock alerts saved" v={String(alerts.length)} />
            <Row k="Example deep link" v={deepLinkFor('apex', 'L', 'blood-red')} />
          </View>
          <Text style={[type.caption, { marginVertical: 10 }]}>
            No names, emails, location or advertising IDs are collected. The device ID is random and only used inside this app.
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              style={styles.button}
              onPress={() => Share.share({ message: JSON.stringify(events, null, 2) })}
            >
              <Text style={styles.buttonText}>Export JSON</Text>
            </Pressable>
            <Pressable style={[styles.button, { borderColor: colours.bloodRedBright }]} onPress={reset}>
              <Text style={styles.buttonText}>Reset demo</Text>
            </Pressable>
          </View>
          <Text style={[type.label, { marginTop: 20 }]}>{events.length} events, newest first</Text>
        </View>
      }
      renderItem={({ item }) => <EventRow event={item} />}
      ListEmptyComponent={<Text style={type.body}>No events yet. Browse a bike to see some.</Text>}
    />
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={type.caption}>{k}</Text>
      <Text style={styles.mono} selectable>
        {v}
      </Text>
    </View>
  );
}

function EventRow({ event }: { event: TrackedEvent }) {
  const time = new Date(event.timestamp).toLocaleTimeString('en-GB');
  const params = Object.entries(event.params).filter(([, v]) => v !== undefined);
  return (
    <View style={styles.event}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.eventName}>{event.event_name}</Text>
        <Text style={type.caption}>{time}</Text>
      </View>
      {params.map(([k, v]) => (
        <Text key={k} style={styles.mono}>
          <Text style={{ color: colours.textMuted }}>{k}: </Text>
          {String(v)}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colours.surface, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colours.border },
  mono: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 12, color: colours.text },
  button: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colours.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: colours.text, fontWeight: '700' },
  event: {
    backgroundColor: colours.surface,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: colours.bloodRedBright,
    gap: 2,
  },
  eventName: { color: colours.text, fontWeight: '800', fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 13 },
});
