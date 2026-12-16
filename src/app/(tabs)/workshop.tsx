// Workshop: placeholder service menu. Booking isn't live in this build.
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { colours, type } from '@/theme';

const SERVICES = [
  { name: '6-week safety check', detail: 'Free with every new Voltway', price: 'Free' },
  { name: 'E-bike service', detail: 'Drivetrain, brakes, gears and a firmware update', price: '£89' },
  { name: 'Motor and battery health check', detail: 'Diagnostics report and range test', price: '£49' },
  { name: 'Puncture repair', detail: 'Same day, while you wait', price: '£15' },
  { name: 'Bike fit', detail: '45 minutes with a fitter, saddle and bar set-up', price: '£75' },
];

export default function Workshop() {
  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={type.display}>Workshop</Text>
      <Text style={[type.body, { marginTop: 6 }]}>
        Servicing by Voltway-trained mechanics at our London studio, or collection from your door inside the M25.
      </Text>

      <Text style={[type.label, styles.section]}>Services</Text>
      {SERVICES.map((s) => (
        <View key={s.name} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{s.name}</Text>
            <Text style={type.caption}>{s.detail}</Text>
          </View>
          <Text style={styles.price}>{s.price}</Text>
        </View>
      ))}

      <View style={[styles.button, styles.disabled]} accessibilityState={{ disabled: true }}>
        <Text style={styles.disabledText}>Online booking opens soon</Text>
      </View>
      <Text style={[type.caption, { textAlign: 'center', marginTop: 8 }]}>Voltway Studio, London · Mon–Sat, 8am–6pm</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 32 },
  section: { marginTop: 24, marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colours.border,
  },
  name: { fontSize: 16, fontWeight: '700', color: colours.text, marginBottom: 2 },
  price: { fontSize: 16, fontWeight: '800', color: colours.text },
  button: { height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  disabled: { backgroundColor: colours.surfaceRaised },
  disabledText: { color: colours.textMuted, fontWeight: '800', fontSize: 16 },
});
