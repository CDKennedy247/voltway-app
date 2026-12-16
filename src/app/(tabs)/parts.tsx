// Parts and accessories: placeholder catalogue. Not purchasable in this build.
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { colours, type } from '@/theme';

const CATEGORIES = [
  {
    name: 'Batteries and chargers',
    items: [
      { name: 'Range extender, 250 Wh', price: '£449' },
      { name: 'Fast charger, 4 A', price: '£129' },
    ],
  },
  {
    name: 'Tyres and wheels',
    items: [
      { name: 'Road tyre, 700 × 30c, e-bike rated', price: '£45' },
      { name: 'Gravel tyre, 700 × 45c', price: '£52' },
    ],
  },
  {
    name: 'Lights and locks',
    items: [
      { name: 'Integrated rear light upgrade', price: '£39' },
      { name: 'Sold Secure Gold D-lock', price: '£79' },
    ],
  },
  {
    name: 'Wear and tear',
    items: [
      { name: 'Brake pads, organic (pair)', price: '£18' },
      { name: 'Chain, 12-speed e-bike', price: '£42' },
    ],
  },
];

export default function Parts() {
  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={type.display}>Parts</Text>
      <Text style={[type.body, { marginTop: 6 }]}>Genuine Voltway parts and accessories, matched to your bike.</Text>
      <View style={styles.banner}>
        <Text style={styles.bannerText}>Parts shop coming soon. Prices are a preview.</Text>
      </View>

      {CATEGORIES.map((c) => (
        <View key={c.name}>
          <Text style={[type.label, styles.section]}>{c.name}</Text>
          {c.items.map((i) => (
            <View key={i.name} style={styles.row}>
              <Text style={[type.body, { flex: 1, color: colours.text }]}>{i.name}</Text>
              <Text style={styles.price}>{i.price}</Text>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 32 },
  banner: { marginTop: 16, padding: 12, borderRadius: 10, backgroundColor: colours.surface, borderLeftWidth: 3, borderLeftColor: colours.bloodRedBright },
  bannerText: { color: colours.textBody, fontWeight: '600' },
  section: { marginTop: 24, marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colours.border,
  },
  price: { fontSize: 15, fontWeight: '800', color: colours.text },
});
