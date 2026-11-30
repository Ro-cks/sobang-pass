import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';

import type { IconName } from '@/components/ui';
import { colors } from '@/theme';

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'index', title: '홈', icon: 'home-outline', iconActive: 'home' },
  { name: 'study', title: '학습', icon: 'book-outline', iconActive: 'book' },
  { name: 'exam', title: '모의고사', icon: 'timer-outline', iconActive: 'timer' },
  { name: 'community', title: '커뮤니티', icon: 'people-outline', iconActive: 'people' },
  { name: 'my', title: 'MY', icon: 'person-circle-outline', iconActive: 'person-circle' },
];

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
      }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? t.iconActive : t.icon} size={23} color={String(color)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
