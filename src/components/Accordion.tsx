// Specialized-style accordion row: full-width title, plus/minus toggle, hairline dividers.
import { useState, type ReactNode } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';

import { colours } from '@/theme';

type Props = { title: string; initiallyOpen?: boolean; children: ReactNode };

export default function Accordion({ title, initiallyOpen = false, children }: Props) {
  const [open, setOpen] = useState(initiallyOpen);

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        onPress={() => {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          setOpen((o) => !o);
        }}
        style={({ pressed }) => [styles.header, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.title}>{title}</Text>
        <Text style={[styles.icon, open && { color: colours.bloodRedBright }]}>{open ? '−' : '+'}</Text>
      </Pressable>
      {open && <View style={styles.content}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colours.textMuted },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 18,
  },
  title: { color: colours.text, fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },
  icon: { color: colours.textBody, fontSize: 26, fontWeight: '300', lineHeight: 28, width: 24, textAlign: 'center' },
  content: { paddingBottom: 18 },
});
