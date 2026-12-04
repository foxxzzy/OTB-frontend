// The five top-level tabs. Tab order and labels live in tabs.ts.

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useBreakpoint } from '@/hooks/useBreakpoint';
import { ClubScreen } from '@/screens/club/ClubScreen';
import { DiscoverScreen } from '@/screens/discover/DiscoverScreen';
import { GamesScreen } from '@/screens/games/GamesScreen';
import { HomeScreen } from '@/screens/home/HomeScreen';
import { ProfileScreen } from '@/screens/profile/ProfileScreen';
import { useWorkspace } from '@/features/club/WorkspaceProvider';

import { AppNavigationBar } from './AppNavigationBar';
import {requestScreenLayout} from '@/components/ui/RequestFeedback';
import type { MainTabParamList } from './routes';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabs() {
  const isExpanded = useBreakpoint() === 'expanded';
  const { personalTab } = useWorkspace();

  return (
    <Tab.Navigator
      screenLayout={requestScreenLayout}
      initialRouteName={personalTab ?? 'Home'}
      screenOptions={{ headerShown: false, tabBarPosition: isExpanded ? 'left' : 'bottom' }}
      tabBar={(props) => <AppNavigationBar {...props} layout={isExpanded ? 'rail' : 'bar'} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Games" component={GamesScreen} />
      <Tab.Screen name="Club" component={ClubScreen} />
      <Tab.Screen name="Discover" component={DiscoverScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
