// GA4-style event tracking. Events go to the console and to the in-app debug log.
// Privacy by design: an anonymous, app-scoped device ID only. No name, email,
// location, advertising ID, or tracking across other apps (no ATT prompt needed).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export type EventName =
  | 'app_opened'
  | 'view_item_list'
  | 'view_item'
  | 'add_to_cart'
  | 'notify_me_tapped'
  | 'push_primer_shown'
  | 'push_primer_accepted'
  | 'push_primer_dismissed'
  | 'push_permission_result'
  | 'notification_scheduled'
  | 'notification_schedule_failed'
  | 'notification_opened';

export type EventParams = Record<string, string | number | boolean | null | undefined>;

export type TrackedEvent = {
  id: string;
  event_name: EventName;
  timestamp: string; // ISO 8601
  device_id: string; // anonymous, random, app-scoped
  session_id: string;
  platform: string;
  params: EventParams;
};

const DEVICE_KEY = 'voltway.device_id';
const EVENTS_KEY = 'voltway.events';
const MAX_EVENTS = 300;

function randomId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

let deviceId = 'pending';
const sessionId = randomId().slice(0, 8);
let events: TrackedEvent[] = [];
let ready = false;
const queue: { name: EventName; params: EventParams }[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function persist() {
  AsyncStorage.setItem(EVENTS_KEY, JSON.stringify(events.slice(0, MAX_EVENTS))).catch(() => {});
}

function record(name: EventName, params: EventParams) {
  const event: TrackedEvent = {
    id: randomId(),
    event_name: name,
    timestamp: new Date().toISOString(),
    device_id: deviceId,
    session_id: sessionId,
    platform: Platform.OS,
    params,
  };
  events = [event, ...events].slice(0, MAX_EVENTS);
  // Console output, visible in the Metro terminal.
  console.log(`[analytics] ${name}`, JSON.stringify(params));
  persist();
  emit();
}

export async function initAnalytics(): Promise<void> {
  if (ready) return;
  try {
    let id = await AsyncStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = randomId();
      await AsyncStorage.setItem(DEVICE_KEY, id);
    }
    deviceId = id;
    const stored = await AsyncStorage.getItem(EVENTS_KEY);
    if (stored) events = JSON.parse(stored);
  } catch {
    deviceId = randomId();
  }
  ready = true;
  queue.splice(0).forEach((e) => record(e.name, e.params));
  emit();
}

export function track(name: EventName, params: EventParams = {}): void {
  if (!ready) {
    queue.push({ name, params });
    return;
  }
  record(name, params);
}

/** Like track(), but jumps the start-up queue so app_opened is always the first event of a session. */
export function trackFirst(name: EventName, params: EventParams = {}): void {
  if (!ready) {
    queue.unshift({ name, params });
    return;
  }
  record(name, params);
}

export function getEvents(): TrackedEvent[] {
  return events;
}

export function getDeviceId(): string {
  return deviceId;
}

export function getSessionId(): string {
  return sessionId;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function clearEvents(): Promise<void> {
  events = [];
  await AsyncStorage.removeItem(EVENTS_KEY);
  emit();
}
