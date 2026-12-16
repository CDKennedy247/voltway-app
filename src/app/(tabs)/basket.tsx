import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import BikeArt from '@/components/BikeArt';
import { COLOURS, formatPrice, getProduct } from '@/data/products';
import { removeFromBasket, useStore } from '@/lib/store';
import { colours, type } from '@/theme';

export default function Basket() {
  const { basket } = useStore();
  const lines = basket
    .map((item) => ({ item, product: getProduct(item.productId) }))
    .filter((l): l is { item: (typeof basket)[number]; product: NonNullable<ReturnType<typeof getProduct>> } => !!l.product);
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.item.qty, 0);

  if (lines.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={type.title}>Your basket is empty</Text>
        <Text style={[type.body, { textAlign: 'center' }]}>Pick a bike, choose your frame size and it'll appear here.</Text>
        <Pressable style={styles.primary} onPress={() => router.navigate('/')}>
          <Text style={styles.primaryText}>Browse bikes</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={type.display}>Basket</Text>
      {lines.map(({ item, product }) => (
        <View key={item.id} style={styles.line} testID="basket-line">
          <Pressable
            style={styles.thumb}
            onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id, size: item.size, colour: item.colour } })}
          >
            <BikeArt style={product.style} colour={item.colour} height={64} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{product.name}</Text>
            <Text style={type.caption}>
              Size {item.size} · {COLOURS[item.colour].name} · Qty {item.qty}
            </Text>
            <Pressable onPress={() => removeFromBasket(item.id)} hitSlop={8}>
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          </View>
          <Text style={styles.price}>{formatPrice(product.price * item.qty)}</Text>
        </View>
      ))}

      <View style={styles.totalRow}>
        <Text style={type.body}>Delivery (London)</Text>
        <Text style={[type.body, { color: colours.text }]}>Free</Text>
      </View>
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Subtotal</Text>
        <Text style={styles.totalLabel}>{formatPrice(subtotal)}</Text>
      </View>

      <View style={[styles.primary, styles.disabled]} accessibilityState={{ disabled: true }}>
        <Text style={[styles.primaryText, { color: colours.textMuted }]}>Checkout coming soon</Text>
      </View>
      <Text style={[type.caption, { textAlign: 'center', marginTop: 8 }]}>
        Checkout isn't part of this demo. Cycle to Work and finance options will appear here.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 32 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colours.border,
  },
  thumb: { width: 96, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colours.border },
  name: { fontSize: 16, fontWeight: '700', color: colours.text },
  remove: { color: colours.bloodRedBright, fontWeight: '600', marginTop: 6, fontSize: 13 },
  price: { fontSize: 16, fontWeight: '800', color: colours.text },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
  totalLabel: { fontSize: 18, fontWeight: '800', color: colours.text },
  primary: {
    backgroundColor: colours.bloodRedBright,
    borderRadius: 10,
    height: 54,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    alignSelf: 'stretch',
  },
  primaryText: { color: colours.onBrand, fontSize: 16, fontWeight: '800' },
  disabled: { backgroundColor: colours.surfaceRaised },
});
