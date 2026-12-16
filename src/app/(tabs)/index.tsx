import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import BikeArt from '@/components/BikeArt';
import { formatPrice, getProduct, PRODUCTS, stockSummary, type Product } from '@/data/products';
import { track } from '@/lib/analytics';
import { useStore } from '@/lib/store';
import { colours, type } from '@/theme';

const BADGE: Record<ReturnType<typeof stockSummary>, { label: string; colour: string }> = {
  in: { label: 'In stock', colour: colours.success },
  partial: { label: 'Some sizes sold out', colour: colours.textMuted },
  low: { label: 'Selling fast', colour: colours.bloodRedBright },
};

export default function ProductList() {
  const { restocked, alerts } = useStore();
  const waiting = alerts.filter((a) => a.status === 'waiting');

  useFocusEffect(
    useCallback(() => {
      track('view_item_list', {
        item_list_id: 'all_ebikes',
        item_list_name: 'All e-bikes',
        items: PRODUCTS.map((p) => p.id).join(','),
      });
    }, []),
  );

  const renderItem = ({ item, index }: { item: Product; index: number }) => {
    const badge = BADGE[stockSummary(item, restocked)];
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${formatPrice(item.price)}`}
        onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.id, source: 'list', index: String(index) } })}
        style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
      >
        <View style={styles.art}>
          <BikeArt style={item.style} colour={item.colours[0]} height={170} />
        </View>
        <View style={styles.cardBody}>
          <Text style={type.label}>{item.category}</Text>
          <View style={styles.row}>
            <Text style={type.title}>{item.name}</Text>
            <Text style={styles.price}>{formatPrice(item.price)}</Text>
          </View>
          <Text style={[type.body, { marginTop: 2 }]}>{item.tagline}</Text>
          <View style={[styles.row, { marginTop: 12 }]}>
            <Text style={styles.range}>⚡ Up to {item.rangeKm} km range</Text>
            <View style={[styles.badge, { borderColor: badge.colour }]}>
              <Text style={[styles.badgeText, { color: badge.colour }]}>{badge.label}</Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <FlatList
      data={PRODUCTS}
      keyExtractor={(p) => p.id}
      renderItem={renderItem}
      contentContainerStyle={{ paddingTop: 8, paddingBottom: 24, paddingHorizontal: 16 }}
      ListHeaderComponent={
        <View style={{ marginBottom: 20 }}>
          <Text style={type.display}>Ride further.{'\n'}Arrive first.</Text>
          <Text style={[type.body, { marginTop: 6 }]}>Electric road, trail, gravel and city bikes. Designed in London.</Text>

          {waiting.length > 0 && (
            <View style={styles.alertsBanner}>
              <Text style={styles.alertsTitle}>🔔 Watching {waiting.length} size{waiting.length > 1 ? 's' : ''} for you</Text>
              {waiting.map((a) => (
                <Text key={a.id} style={type.caption}>
                  {getProduct(a.productId)?.name} · size {a.size} ·{' '}
                  {a.colourPreference === 'any_colour' ? 'any colour' : 'this colour'}
                  {a.channel === 'in_app' ? ' · shown here, alerts off' : ''}
                </Text>
              ))}
            </View>
          )}
        </View>
      }
      ListFooterComponent={
        <Pressable onPress={() => router.push('/debug')} style={styles.debugLink}>
          <Text style={type.caption}>Demo tools · event log</Text>
        </Pressable>
      }
      ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
    />
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colours.surface, overflow: 'hidden', borderWidth: 1, borderColor: colours.border },
  art: { backgroundColor: '#FFFFFF', paddingVertical: 8, paddingHorizontal: 12 },
  cardBody: { padding: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  price: { fontSize: 18, fontWeight: '700', color: colours.text },
  range: { fontSize: 13, color: colours.textBody, fontWeight: '600' },
  badge: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  alertsBanner: {
    marginTop: 18,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colours.surfaceRaised,
    borderLeftWidth: 3,
    borderLeftColor: colours.bloodRedBright,
    gap: 4,
  },
  alertsTitle: { color: colours.text, fontWeight: '700', marginBottom: 2 },
  debugLink: { alignItems: 'center', paddingVertical: 24 },
});
