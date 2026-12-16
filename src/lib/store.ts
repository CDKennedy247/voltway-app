// Local app state: back-in-stock requests, push-primer history and simulated restocks.
// Everything stays on the device. Nothing is sent to a server.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { ColourId, Restocks, Size } from '@/data/products';

export type ColourPreference = 'this_colour' | 'any_colour';

export type StockAlert = {
  id: string;
  productId: string;
  size: Size;
  colour: ColourId; // the colour they were looking at
  colourPreference: ColourPreference;
  createdAt: string;
  channel: 'push' | 'in_app'; // in_app = badge only, because push is off
  status: 'waiting' | 'notified';
};

export type PrimerState = {
  shownCount: number; // primer shown max twice: first notify-me, plus one re-ask
  dismissedCount: number;
  accepted: boolean;
};

export type BasketItem = {
  id: string;
  productId: string;
  size: Size;
  colour: ColourId;
  qty: number;
};

type State = {
  basket: BasketItem[];
  alerts: StockAlert[];
  primer: PrimerState;
  restocked: Restocks; // simulated restocks for the demo
};

const KEY = 'voltway.state.v1';
const initial: State = {
  basket: [],
  alerts: [],
  primer: { shownCount: 0, dismissedCount: 0, accepted: false },
  restocked: {},
};

let state: State = initial;
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}

export async function initStore(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) state = { ...initial, ...JSON.parse(raw) };
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}

export function getState(): State {
  return state;
}

export const MAX_PRIMER_SHOWS = 2;

export function recordPrimerShown() {
  set({ primer: { ...state.primer, shownCount: state.primer.shownCount + 1 } });
}
export function recordPrimerDismissed() {
  set({ primer: { ...state.primer, dismissedCount: state.primer.dismissedCount + 1 } });
}
export function recordPrimerAccepted() {
  set({ primer: { ...state.primer, accepted: true } });
}

export function addAlert(alert: Omit<StockAlert, 'id' | 'createdAt' | 'status'>): StockAlert {
  const full: StockAlert = {
    ...alert,
    id: `${Date.now()}`,
    createdAt: new Date().toISOString(),
    status: 'waiting',
  };
  // One request per product + size: a new one replaces the old.
  const others = state.alerts.filter((a) => !(a.productId === alert.productId && a.size === alert.size));
  set({ alerts: [full, ...others] });
  return full;
}

/** Adds one of a variant; the same variant twice bumps the quantity. */
export function addToBasket(productId: string, size: Size, colour: ColourId): void {
  const existing = state.basket.find((i) => i.productId === productId && i.size === size && i.colour === colour);
  if (existing) {
    set({ basket: state.basket.map((i) => (i === existing ? { ...i, qty: i.qty + 1 } : i)) });
  } else {
    set({ basket: [...state.basket, { id: `${Date.now()}`, productId, size, colour, qty: 1 }] });
  }
}

export function removeFromBasket(id: string): void {
  set({ basket: state.basket.filter((i) => i.id !== id) });
}

export function markNotified(alertId: string) {
  set({ alerts: state.alerts.map((a) => (a.id === alertId ? { ...a, status: 'notified' } : a)) });
}

export function scheduleRestock(variantKey: string, at: number) {
  set({ restocked: { ...state.restocked, [variantKey]: at } });
}

export function findAlert(productId: string, size: Size): StockAlert | undefined {
  return state.alerts.find((a) => a.productId === productId && a.size === size);
}

export async function resetDemo(): Promise<void> {
  state = initial;
  listeners.forEach((l) => l());
  await AsyncStorage.removeItem(KEY);
}
