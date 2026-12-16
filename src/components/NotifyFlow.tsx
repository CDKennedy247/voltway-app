// Notify-me sheet and push primer, in one modal so the two steps never fight over presentation.
//
// Permission rules:
// - The OS prompt is never shown at launch. It only follows a notify-me intent and a "Turn on alerts" tap.
// - "Not now" is respected: the request is saved and shown in the app instead.
// - We re-ask at most once more, and only on a later notify-me intent (MAX_PRIMER_SHOWS = 2).
// - If the OS permission is denied, we never show the primer again: we offer Settings instead.
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLOURS, SIZES, unitsFor, type ColourId, type Product, type Size } from '@/data/products';
import { track } from '@/lib/analytics';
import { getPermissionStatus, requestPermission, scheduleBackInStock } from '@/lib/notifications';
import {
  addAlert,
  getState,
  MAX_PRIMER_SHOWS,
  recordPrimerAccepted,
  recordPrimerDismissed,
  recordPrimerShown,
  useStore,
  type ColourPreference,
} from '@/lib/store';
import { colours, type } from '@/theme';

export type Outcome = 'push_scheduled' | 'in_app' | 'denied';

type Props = {
  visible: boolean;
  product: Product;
  size: Size;
  colour: ColourId;
  onClose: () => void;
  onDone: (outcome: Outcome) => void;
};

export default function NotifyFlow({ visible, product, size: initialSize, colour, onClose, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const { restocked } = useStore();
  const [step, setStep] = useState<'sheet' | 'primer'>('sheet');
  const [size, setSize] = useState<Size>(initialSize);
  const [pref, setPref] = useState<ColourPreference>('this_colour');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (visible) {
      setStep('sheet');
      setSize(initialSize);
      setPref('this_colour');
      setBusy(false);
    }
  }, [visible, initialSize]);

  const soldOutSizes = SIZES.filter((s) => unitsFor(product, colour, s, restocked) === 0);
  // If the size is already in stock in another colour, "any colour" makes no sense: they can buy now.
  const inStockElsewhere = product.colours.find((c) => c !== colour && unitsFor(product, c, size, restocked) > 0);
  useEffect(() => {
    if (inStockElsewhere) setPref('this_colour');
  }, [inStockElsewhere]);

  async function finishWithPush() {
    const alert = addAlert({ productId: product.id, size, colour, colourPreference: pref, channel: 'push' });
    const ok = await scheduleBackInStock(alert, product);
    if (!ok) {
      // Keep the request in-app rather than promising an alert we couldn't schedule.
      addAlert({ productId: product.id, size, colour, colourPreference: pref, channel: 'in_app' });
      return onDone('in_app');
    }
    onDone('push_scheduled');
  }

  function finishInApp(outcome: Outcome) {
    addAlert({ productId: product.id, size, colour, colourPreference: pref, channel: 'in_app' });
    onDone(outcome);
  }

  async function confirm() {
    if (busy) return;
    setBusy(true);
    track('notify_me_tapped', {
      item_id: product.id,
      size,
      colour,
      colour_preference: pref,
    });

    const status = await getPermissionStatus();
    if (status === 'granted') return finishWithPush();
    if (status === 'denied') return finishInApp('denied');

    // Undetermined: prime first, if we still have an ask left.
    const { primer } = getState();
    if (primer.shownCount < MAX_PRIMER_SHOWS) {
      recordPrimerShown();
      track('push_primer_shown', { attempt: primer.shownCount + 1, trigger: 'notify_me', item_id: product.id });
      setStep('primer');
      setBusy(false);
      return;
    }
    finishInApp('in_app');
  }

  async function acceptPrimer() {
    if (busy) return;
    setBusy(true);
    const attempt = getState().primer.shownCount;
    recordPrimerAccepted();
    track('push_primer_accepted', { attempt, item_id: product.id });
    const status = await requestPermission(); // the real iOS prompt
    if (status === 'granted') return finishWithPush();
    finishInApp('denied');
  }

  function dismissPrimer() {
    const attempt = getState().primer.shownCount;
    recordPrimerDismissed();
    track('push_primer_dismissed', { attempt, item_id: product.id, reask_left: attempt < MAX_PRIMER_SHOWS });
    finishInApp('in_app');
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={step === 'sheet' ? onClose : undefined} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }, step === 'primer' && styles.primerSheet]}>
        {step === 'sheet' ? (
          <>
            <View style={styles.handle} />
            <Text style={type.title}>Get told when it's back</Text>
            <Text style={[type.body, { marginTop: 4 }]}>{product.name}</Text>

            <Text style={[type.label, styles.label]}>Your frame size</Text>
            <View style={styles.row}>
              {soldOutSizes.map((s) => (
                <Pressable key={s} onPress={() => setSize(s)} style={[styles.chip, size === s && styles.chipOn]}>
                  <Text style={styles.chipText}>{s}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={[type.caption, { marginTop: 6 }]}>Size matters most on a bike, so we only alert you for your size.</Text>

            <Text style={[type.label, styles.label]}>Colour</Text>
            <Option
              selected={pref === 'this_colour'}
              title={`Only ${COLOURS[colour].name}`}
              subtitle="Wait for this exact colour"
              onPress={() => setPref('this_colour')}
            />
            {inStockElsewhere ? (
              <Text style={[type.caption, { marginBottom: 6 }]}>
                Size {size} is in stock now in {COLOURS[inStockElsewhere].name}.
              </Text>
            ) : (
              <Option
                selected={pref === 'any_colour'}
                title="Any colour"
                subtitle="Tell me when any colour lands in my size"
                onPress={() => setPref('any_colour')}
              />
            )}

            <Pressable style={[styles.primary, busy && { opacity: 0.6 }]} onPress={confirm} disabled={busy}>
              <Text style={styles.primaryText}>Notify me</Text>
            </Pressable>
            <Pressable onPress={onClose} style={styles.textButton}>
              <Text style={styles.textButtonText}>Cancel</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.bell}>🔔</Text>
            <Text style={[type.display, { textAlign: 'center' }]}>Be first when{'\n'}your size lands</Text>
            <Text style={[type.body, styles.centre, { marginTop: 10 }]}>
              Size {size} frames on the {product.name.replace('Voltway ', '')} usually sell out within days of a restock. A notification is the quickest way to hear.
            </Text>
            <View style={styles.points}>
              <Point text="Only for the bikes and sizes you ask us to watch" />
              <Point text="No marketing messages unless you choose them" />
              <Point text="Turn it off any time in Settings" />
            </View>
            <Pressable style={[styles.primary, busy && { opacity: 0.6 }]} onPress={acceptPrimer} disabled={busy}>
              <Text style={styles.primaryText}>Turn on alerts</Text>
            </Pressable>
            <Pressable onPress={dismissPrimer} style={styles.textButton} disabled={busy}>
              <Text style={styles.textButtonText}>Not now</Text>
            </Pressable>
          </>
        )}
      </View>
    </Modal>
  );
}

function Option(props: { selected: boolean; title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: props.selected }}
      style={[styles.option, props.selected && { borderColor: colours.text }]}
    >
      <View style={[styles.radio, props.selected && styles.radioOn]} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colours.text, fontWeight: '700' }}>{props.title}</Text>
        <Text style={type.caption}>{props.subtitle}</Text>
      </View>
    </Pressable>
  );
}

function Point({ text }: { text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <Text style={{ color: colours.bloodRedBright, fontWeight: '900' }}>✓</Text>
      <Text style={[type.body, { flex: 1 }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    backgroundColor: colours.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: colours.border,
  },
  primerSheet: { paddingTop: 36 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colours.border, marginBottom: 16 },
  label: { marginTop: 20, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10 },
  chip: {
    width: 56,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colours.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { borderColor: colours.text, borderWidth: 2, backgroundColor: colours.surfaceRaised },
  chipText: { color: colours.text, fontWeight: '700', fontSize: 16 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colours.border,
    marginBottom: 10,
  },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colours.textMuted },
  radioOn: { borderColor: colours.bloodRedBright, backgroundColor: colours.bloodRedBright },
  primary: {
    backgroundColor: colours.bloodRedBright,
    borderRadius: 10,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  primaryText: { color: colours.onBrand, fontSize: 16, fontWeight: '800' },
  textButton: { alignItems: 'center', paddingVertical: 14 },
  textButtonText: { color: colours.textBody, fontWeight: '600', fontSize: 15 },
  bell: { fontSize: 48, textAlign: 'center', marginBottom: 12 },
  centre: { textAlign: 'center' },
  points: { gap: 10, marginTop: 20, marginBottom: 8 },
});
