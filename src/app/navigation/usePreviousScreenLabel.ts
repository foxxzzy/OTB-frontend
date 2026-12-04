import { useNavigationState, type NavigationState } from '@react-navigation/native';

import { TABS } from './tabs';

// Screens reached from several places (e.g. a game opened from Home, Games
// or a player page) label their back button with where the user came from.
const SCREEN_LABELS: Record<string, string> = {
  GameDetails: 'Game',
  Opponent: 'Player',
  Members: 'Members',
  ConfirmGame: 'Back',
};

function labelForRoute(route: NavigationState['routes'][number]): string | undefined {
  if (route.name === 'MainTabs') {
    const tabState = route.state;
    const tabName = tabState ? tabState.routes[tabState.index ?? 0].name : 'Home';
    return TABS.find((tab) => tab.key === tabName)?.label;
  }
  return SCREEN_LABELS[route.name];
}

export function usePreviousScreenLabel(fallback = 'Back'): string {
  return useNavigationState((state) => {
    const previous = state.routes[state.index - 1];
    return (previous && labelForRoute(previous)) ?? fallback;
  });
}
