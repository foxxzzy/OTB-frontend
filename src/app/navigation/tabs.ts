import type { NavItem } from '@/components/layout/navItem';
import { ClubIcon, DiscoverIcon, GamesIcon, HomeIcon, ProfileIcon } from '@/components/ui/icons';

import type { MainTabParamList } from './routes';

export interface TabDefinition extends NavItem {
  key: keyof MainTabParamList;
}

// Order and labels of the main tabs, shared by the phone tab bar and the
// tablet side rail.
export const TABS: TabDefinition[] = [
  { key: 'Home', label: 'Home', Icon: HomeIcon },
  { key: 'Games', label: 'Games', Icon: GamesIcon },
  { key: 'Club', label: 'Clubs', Icon: ClubIcon },
  { key: 'Discover', label: 'Discover', Icon: DiscoverIcon },
  { key: 'Profile', label: 'Profile', Icon: ProfileIcon },
];
