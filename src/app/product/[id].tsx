import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import { Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Accordion from '@/components/Accordion';
import BikeArt from '@/components/BikeArt';
import NotifyFlow, { type Outcome } from '@/components/NotifyFlow';
import {
  COLOURS,
  formatPrice,
  getProduct,
  SIZES,
  unitsFor,
  type ColourId,
  type Size,
} from '@/data/products';
import { infoSections, type InfoBlock } from '@/data/productInfo';
import { track } from '@/lib/analytics';
import { addToBasket, useStore } from '@/lib/store';
import { colours, type } from '@/theme';

export default function ProductDetail() {
  const params = useLocalSearchParams<{ id: string; size?: string; colour?: string; source?: string }>();
  const product = getProduct(params.id);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { restocked, alerts } = useStore();

  const initialColour = (product?.colours.includes(params.colour as ColourId) ? params.colour : product?.colours[0]) as ColourId;
  const initialSize = SIZES.includes(params.size as Size) ? (params.size as Size) : null;

  const [colour, setColour] = useState<ColourId>(initialColour);
  const [size, setSize] = useState<Size | null>(initialSize);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [basketNote, setBasketNote] = useState(false);
  const [page, setPage] = useState(0);
  const tracked = useRef(false);
  // Sticky footer: appears once the in-page call to action has scrolled out of view.
  const scrollRef = useRef<ScrollViewInstance>(null);
  const layout = useRef({ bodyY: 0, ctaY: Number.MAX_SAFE_INTEGER, sizesY: 0 });
  const [showSticky, setShowSticky] = useState(false);

  // A deep link or notification can land here with a variant: keep the selection in sync.
  useEffect(() => {
    if (params.colour && product?.colours.includes(params.colour as ColourId)) setColour(params.colour as ColourId);
    if (params.size && SIZES.includes(params.size as Size)) setSize(params.size as Size);
  }, [params.colour, params.size, product]);

  useEffect(() => {
    if (!product || tracked.current) return;
    tracked.current = true;
    track('view_item', {
      item_id: product.id,
      item_name: product.name,
      item_category: product.category,
      price: product.price,
      currency: 'GBP',
      colour: initialColour,
      size: initialSize ?? 'none',
      source: params.source ?? 'direct',
    });
  }, [product, initialColour, initialSize, params.source]);

  if (!product) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Text style={type.title}>We couldn't find that bike</Text>
        <Pressable onPress={() => router.replace('/')} style={[styles.primary, { marginTop: 16, alignSelf: 'stretch' }]}>
          <Text style={styles.primaryText}>See all bikes</Text>
        </Pressable>
      </View>
    );
  }

  const units = size ? unitsFor(product, colour, size, restocked) : null;
  const otherColourInSize =
    size && units === 0 ? product.colours.find((c) => c !== colour && unitsFor(product, c, size, restocked) > 0) : undefined;
  const existingAlert = size ? alerts.find((a) => a.productId === product.id && a.size === size && a.status === 'waiting') : undefined;
  const fromNotification = params.source === 'notification';

  function addItem() {
    if (!product || !size) return;
    addToBasket(product.id, size, colour);
    track('add_to_cart', {
      item_id: product.id,
      item_name: product.name,
      size,
      colour,
      price: product.price,
      currency: 'GBP',
      quantity: 1,
    });
    setBasketNote(true);
  }

  return (
    <>
      <Stack.Screen options={{ title: product.name.replace('Voltway ', '') }} />
      <ScrollView
        ref={scrollRef}
        // Leave room below the accordions so the in-page CTA can always scroll away and the sticky bar takes over.
        contentContainerStyle={{ paddingBottom: insets.bottom + Math.max(160, height * 0.35) }}
        scrollEventThrottle={32}
        onScroll={(e) => {
          // Show once the in-page button starts to slide under the header.
          const { bodyY, ctaY } = layout.current;
          setShowSticky(e.nativeEvent.contentOffset.y > bodyY + ctaY);
        }}
      >
        {fromNotification && size && units! > 0 && (
          <View style={styles.restockBanner}>
            <Text style={styles.restockTitle}>It's back: size {size} in {COLOURS[colour].name}</Text>
            <Text style={[type.caption, { color: colours.onBrand }]}>We've selected it for you.</Text>
          </View>
        )}

        {/* Gallery */}
        <ScrollView
          horizontal
          pagingEnabled
          style={styles.gallery}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          <View style={[styles.slide, { width }]}>
            <BikeArt style={product.style} colour={colour} height={240} />
          </View>
          <View style={[styles.slide, styles.statSlide, { width }]}>
            <Text style={[type.label, styles.statLabel]}>Battery range</Text>
            <Text style={styles.bigStat}>{product.rangeKm} km</Text>
            <Text style={styles.statText}>{product.specs.find((s) => s.label === 'Battery')?.value}</Text>
          </View>
          <View style={[styles.slide, styles.statSlide, { width }]}>
            <Text style={[type.label, styles.statLabel]}>Motor</Text>
            <Text style={styles.bigStat}>{product.specs.find((s) => s.label === 'Motor')?.value.split(',')[1]?.trim()}</Text>
            <Text style={styles.statText}>{product.specs.find((s) => s.label === 'Motor')?.value.split(',')[0]}</Text>
          </View>
        </ScrollView>
        <View style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, page === i && { backgroundColor: colours.bloodRedBright, width: 18 }]} />
          ))}
        </View>

        <View style={styles.body} onLayout={(e) => (layout.current.bodyY = e.nativeEvent.layout.y)}>
          <Text style={type.label}>{product.category}</Text>
          <Text style={[type.display, { marginTop: 4 }]}>{product.name}</Text>
          <Text style={styles.price}>{formatPrice(product.price)}</Text>
          <Text style={[type.body, { marginTop: 8 }]}>{product.description}</Text>

          {/* Colour */}
          <Text style={[type.label, styles.sectionLabel]}>Colour · {COLOURS[colour].name}</Text>
          <View style={styles.swatches}>
            {product.colours.map((c) => (
              <Pressable
                key={c}
                accessibilityLabel={COLOURS[c].name}
                onPress={() => {
                  setColour(c);
                  setOutcome(null);
                }}
                style={[styles.swatchRing, colour === c && { borderColor: colours.text }]}
              >
                <View style={[styles.swatch, { backgroundColor: COLOURS[c].hex }]} />
              </Pressable>
            ))}
          </View>

          {/* Size */}
          <Text style={[type.label, styles.sectionLabel]}>Frame size</Text>
          <View style={styles.sizes} onLayout={(e) => (layout.current.sizesY = e.nativeEvent.layout.y)}>
            {SIZES.map((s) => {
              const out = unitsFor(product, colour, s, restocked) === 0;
              const selected = size === s;
              return (
                <Pressable
                  key={s}
                  accessibilityLabel={`Size ${s}${out ? ', sold out' : ''}`}
                  onPress={() => {
                    setSize(s);
                    setOutcome(null);
                    setBasketNote(false);
                  }}
                  style={[styles.sizeChip, selected && styles.sizeChipSelected, out && !selected && { opacity: 0.55 }]}
                >
                  <Text style={[styles.sizeText, out && styles.sizeTextOut]}>{s}</Text>
                  {out && <Text style={styles.soldOut}>Sold out</Text>}
                </Pressable>
              );
            })}
          </View>
          <Text style={[type.caption, { marginTop: 8 }]}>S 160–170 cm · M 170–178 cm · L 178–186 cm · XL 186–195 cm</Text>

          {/* Call to action */}
          <View
            style={{ marginTop: 20 }}
            onLayout={(e) => {
              layout.current.ctaY = e.nativeEvent.layout.y;
            }}
          >
            {!size && (
              <View style={[styles.primary, styles.disabled]}>
                <Text style={[styles.primaryText, { color: colours.textMuted }]}>Select a frame size</Text>
              </View>
            )}

            {size && units! > 0 && (
              <>
                <Text style={styles.stockLine}>
                  ● In stock{units! <= 2 ? `, only ${units} left` : ''} · Free London delivery
                </Text>
                <Pressable style={styles.primary} onPress={addItem}>
                  <Text style={styles.primaryText}>Add to basket</Text>
                </Pressable>
                {basketNote && (
                  <Pressable onPress={() => router.navigate('/basket')} style={styles.addedRow}>
                    <Text style={styles.addedText}>✓ Added to basket</Text>
                    <Text style={styles.addedLink}>View basket ›</Text>
                  </Pressable>
                )}
              </>
            )}

            {size && units === 0 && (
              <>
                <Text style={[styles.stockLine, { color: colours.bloodRedBright }]}>
                  Size {size} in {COLOURS[colour].name} is sold out
                </Text>
                {otherColourInSize && (
                  <Pressable onPress={() => setColour(otherColourInSize)} style={styles.altColour}>
                    <Text style={type.body}>
                      Size {size} is in stock in <Text style={{ color: colours.text, fontWeight: '700' }}>{COLOURS[otherColourInSize].name}</Text>. Switch colour ›
                    </Text>
                  </Pressable>
                )}
                {existingAlert && !outcome ? (
                  <View style={styles.watching}>
                    <Text style={styles.watchingTitle}>🔔 We're watching size {size} for you</Text>
                    <Text style={type.caption}>
                      {existingAlert.colourPreference === 'any_colour' ? 'Any colour' : COLOURS[existingAlert.colour].name}
                      {existingAlert.channel === 'push' ? ' · notification on' : ' · shown in the app'}
                    </Text>
                  </View>
                ) : (
                  !outcome && (
                    <Pressable style={styles.primary} onPress={() => setNotifyOpen(true)}>
                      <Text style={styles.primaryText}>Notify me when it's back</Text>
                    </Pressable>
                  )
                )}
              </>
            )}

            {outcome && <OutcomeCard outcome={outcome} size={size} />}
          </View>

          {/* Specification and buying info, Specialized-style accordions */}
          <View style={styles.accordions}>
            <Accordion title="Specification" initiallyOpen>
              {product.specs.map((s, i) => (
                <View key={s.label} style={[styles.specRow, i === product.specs.length - 1 && { borderBottomWidth: 0 }]}>
                  <Text style={type.body}>{s.label}</Text>
                  <Text style={[type.body, styles.specValue]}>{s.value}</Text>
                </View>
              ))}
            </Accordion>
            {infoSections(product).map((section) => (
              <Accordion key={section.id} title={section.title}>
                <InfoBlocks blocks={section.blocks} />
              </Accordion>
            ))}
          </View>
        </View>
      </ScrollView>

      {showSticky && (
        <View testID="sticky-cta" style={[styles.sticky, { paddingBottom: insets.bottom + 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.stickyName} numberOfLines={1}>
              {product.name}
            </Text>
            <Text style={styles.stickyPrice}>
              {formatPrice(product.price)}
              <Text style={type.caption}>
                {'  '}
                {size ? `${size} · ${COLOURS[colour].name}` : COLOURS[colour].name}
              </Text>
            </Text>
            {basketNote && <Text style={[type.caption, { color: colours.success }]}>✓ Added to basket</Text>}
          </View>
          {!size ? (
            <Pressable
              style={[styles.stickyButton, styles.stickyButtonDark]}
              onPress={() => scrollRef.current?.scrollTo({ y: layout.current.bodyY + layout.current.sizesY - 60, animated: true })}
            >
              <Text style={styles.primaryText}>Select size</Text>
            </Pressable>
          ) : units! > 0 ? (
            <Pressable style={styles.stickyButton} onPress={addItem}>
              <Text style={styles.primaryText}>Add to basket</Text>
            </Pressable>
          ) : existingAlert || outcome ? (
            <View style={[styles.stickyButton, styles.stickyButtonGhost]}>
              <Text style={[styles.primaryText, { color: colours.text }]}>🔔 Watching</Text>
            </View>
          ) : (
            <Pressable style={styles.stickyButton} onPress={() => setNotifyOpen(true)}>
              <Text style={styles.primaryText}>Notify me</Text>
            </Pressable>
          )}
        </View>
      )}

      {size && (
        <NotifyFlow
          visible={notifyOpen}
          product={product}
          size={size}
          colour={colour}
          onClose={() => setNotifyOpen(false)}
          onDone={(o) => {
            setNotifyOpen(false);
            setOutcome(o);
          }}
        />
      )}
    </>
  );
}

function InfoBlocks({ blocks }: { blocks: InfoBlock[] }) {
  return (
    <View style={styles.infoGap}>
      {blocks.map((b, i) => {
        if (b.kind === 'qa')
          return (
            <View key={i}>
              <Text style={styles.question}>{b.q}</Text>
              <Text style={type.body}>{b.a}</Text>
            </View>
          );
        if (b.kind === 'row')
          return (
            <View key={i} style={[styles.specRow, { paddingVertical: 8 }]}>
              <Text style={[type.body, { flexShrink: 1 }]}>{b.label}</Text>
              <Text style={[type.body, styles.specValue]}>{b.value}</Text>
            </View>
          );
        if (b.kind === 'note')
          return (
            <Text key={i} style={styles.note}>
              {b.text}
            </Text>
          );
        return (
          <Text key={i} style={type.body}>
            {b.text}
          </Text>
        );
      })}
    </View>
  );
}

function OutcomeCard({ outcome, size }: { outcome: Outcome; size: Size | null }) {
  if (outcome === 'push_scheduled') {
    return (
      <View style={styles.watching}>
        <Text style={styles.watchingTitle}>🔔 Done. We'll tell you the moment size {size} lands.</Text>
        <Text style={type.caption}>Demo: a restock is simulated in about 10 seconds. Lock your phone to see it.</Text>
      </View>
    );
  }
  if (outcome === 'in_app') {
    return (
      <View style={styles.watching}>
        <Text style={styles.watchingTitle}>No problem. We'll keep watching size {size}.</Text>
        <Text style={type.caption}>You'll see it at the top of the bikes list when it's back. You can turn on alerts any time.</Text>
      </View>
    );
  }
  return (
    <View style={styles.watching}>
      <Text style={styles.watchingTitle}>Notifications are off for Voltway</Text>
      <Text style={type.caption}>
        Your request is saved and we'll show it in the app. To get an alert the moment it's back, turn on notifications in Settings.
      </Text>
      <Pressable onPress={() => Linking.openSettings()} style={[styles.secondary, { marginTop: 12 }]}>
        <Text style={styles.secondaryText}>Open Settings</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  restockBanner: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colours.bloodRed,
  },
  restockTitle: { color: colours.onBrand, fontWeight: '800', fontSize: 15 },
  gallery: { backgroundColor: '#FFFFFF' },
  addedRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingVertical: 4 },
  addedText: { color: colours.success, fontWeight: '700' },
  addedLink: { color: colours.text, fontWeight: '700' },
  sticky: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colours.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colours.border,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
  stickyName: { fontSize: 14, fontWeight: '700', color: colours.text },
  stickyPrice: { fontSize: 17, fontWeight: '800', color: colours.text, marginTop: 2 },
  stickyButton: {
    backgroundColor: colours.bloodRedBright,
    borderRadius: 10,
    height: 48,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickyButtonDark: { backgroundColor: colours.black },
  stickyButtonGhost: { backgroundColor: colours.surface, borderWidth: 1, borderColor: colours.border },
  statLabel: { color: colours.textMuted },
  statText: { fontSize: 15, color: colours.textBody },
  accordions: { marginTop: 28, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colours.textMuted },
  specValue: { color: colours.text, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 16 },
  infoGap: { gap: 12 },
  question: { color: colours.text, fontWeight: '700', fontSize: 15, marginBottom: 4 },
  note: { fontSize: 12, color: colours.textMuted, fontStyle: 'italic' },
  slide: { height: 260, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  statSlide: { alignItems: 'flex-start', paddingHorizontal: 32 },
  bigStat: { fontSize: 56, fontWeight: '900', color: colours.text, marginVertical: 4 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colours.border },
  body: { paddingHorizontal: 16, paddingTop: 16 },
  price: { fontSize: 22, fontWeight: '700', color: colours.text, marginTop: 6 },
  sectionLabel: { marginTop: 24, marginBottom: 10 },
  swatches: { flexDirection: 'row', gap: 12 },
  swatchRing: { padding: 3, borderRadius: 999, borderWidth: 2, borderColor: 'transparent' },
  swatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colours.textMuted },
  sizes: { flexDirection: 'row', gap: 10 },
  sizeChip: {
    flex: 1,
    height: 56,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colours.border,
    backgroundColor: colours.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeChipSelected: { borderColor: colours.text, borderWidth: 2 },
  sizeText: { color: colours.text, fontSize: 17, fontWeight: '700' },
  sizeTextOut: { textDecorationLine: 'line-through', color: colours.textMuted },
  soldOut: { fontSize: 9, color: colours.textMuted, marginTop: 2, letterSpacing: 0.5 },
  stockLine: { color: colours.success, fontWeight: '600', marginBottom: 10 },
  primary: {
    backgroundColor: colours.bloodRedBright,
    borderRadius: 10,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: colours.onBrand, fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  disabled: { backgroundColor: colours.surfaceRaised },
  secondary: { borderWidth: 1, borderColor: colours.textBody, borderRadius: 10, height: 46, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colours.text, fontWeight: '700' },
  altColour: { padding: 12, borderRadius: 10, backgroundColor: colours.surface, marginBottom: 10 },
  watching: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: colours.surfaceRaised,
    borderLeftWidth: 3,
    borderLeftColor: colours.bloodRedBright,
    gap: 4,
  },
  watchingTitle: { color: colours.text, fontWeight: '700', fontSize: 15 },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colours.border,
  },
});
