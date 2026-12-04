import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { View } from 'react-native';

import { BottomTabBar } from '@/components/layout/BottomTabBar';
import { ScanButton } from '@/components/layout/ScanButton';
import { SCANNING_AVAILABLE } from '@/features/scanning/scanningAvailability';
import { SideRail } from '@/components/layout/SideRail';

import { TABS } from './tabs';

interface AppNavigationBarProps extends BottomTabBarProps {
  layout: 'bar' | 'rail';
}

// Adapts React Navigation's tab state to our presentational tab bar / side
// rail, which know nothing about the navigation library.
export function AppNavigationBar({ state, navigation, layout }: AppNavigationBarProps) {
  const activeKey = state.routes[state.index].name;

  const selectTab = (key: string) => {
    const route = state.routes.find((candidate) => candidate.name === key);
    if (!route) return;
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (!event.defaultPrevented && route.name !== activeKey) navigation.navigate(route.name, route.params);
  };

  if (layout === 'rail') {
    return <SideRail items={TABS} activeKey={activeKey} onSelect={selectTab} onScan={() => navigation.navigate(SCANNING_AVAILABLE ? 'Camera' : 'GameEditor')} />;
  }

  return (
    <View>
      {/* Home has its own large scan button, so the floating one is hidden there. */}
      {activeKey !== 'Home' && (
        <View style={{ position: 'absolute', right: 0, bottom: '100%' }}>
          <ScanButton />
        </View>
      )}
      <BottomTabBar items={TABS} activeKey={activeKey} onSelect={selectTab} />
    </View>
  );
}
