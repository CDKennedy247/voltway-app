import { Tabs } from 'expo-router/js-tabs';

import { AccountButton, HeaderLogo } from '@/components/HeaderBits';
import { BagIcon, BikeIcon, CogIcon, WrenchIcon } from '@/components/Icons';
import { useStore } from '@/lib/store';
import { colours } from '@/theme';

export default function TabsLayout() {
  const { basket } = useStore();
  const count = basket.reduce((n, i) => n + i.qty, 0);

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colours.bg },
        headerShadowVisible: false,
        headerTitleAlign: 'center',
        headerTitle: () => <HeaderLogo />,
        headerRight: () => <AccountButton />,
        tabBarActiveTintColor: colours.bloodRedBright,
        tabBarInactiveTintColor: colours.textMuted,
        tabBarStyle: { backgroundColor: colours.bg, borderTopColor: colours.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: colours.bg },
      }}
    >
      <Tabs.Screen
        name="workshop"
        options={{ title: 'Workshop', tabBarIcon: ({ color }) => <WrenchIcon color={String(color)} /> }}
      />
      <Tabs.Screen name="index" options={{ title: 'Bikes', tabBarIcon: ({ color }) => <BikeIcon color={String(color)} /> }} />
      <Tabs.Screen name="parts" options={{ title: 'Parts', tabBarIcon: ({ color }) => <CogIcon color={String(color)} /> }} />
      <Tabs.Screen
        name="basket"
        options={{
          title: 'Basket',
          tabBarIcon: ({ color }) => <BagIcon color={String(color)} />,
          tabBarBadge: count > 0 ? count : undefined,
          tabBarBadgeStyle: { backgroundColor: colours.bloodRedBright, color: colours.onBrand, fontSize: 11 },
        }}
      />
    </Tabs>
  );
}
