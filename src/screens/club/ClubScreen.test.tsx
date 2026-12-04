jest.mock('@/features/sharing/sharingRepository',()=>({moderateShare:jest.fn()}));
jest.mock('@/components/layout/BackButton',()=>({BackButton:'BackButton'}));
jest.mock('@/features/club/schedulingRepository',()=>({switchCommitment:jest.fn()}));
import { Children, isValidElement, type ReactNode } from 'react';
import { useWorkspace } from '@/features/club/WorkspaceProvider';
import { useFocusedData } from '@/hooks/useFocusedData';
import { useLoadedProfile } from '@/features/profile/useProfile';
import type { ClubOverview } from '@/features/club/clubApiTypes';
import { ClubPicker } from './components/ClubDialogs';
import { ClubScreen } from './ClubScreen';
import { ClubManagementBubbles } from './components/ClubManagementBubbles';

jest.mock('@/features/club/WorkspaceProvider', () => ({ useWorkspace: jest.fn() }));
jest.mock('@/features/club/fixtureRepository', () => ({ listFixtures: jest.fn() }));
jest.mock('@/features/profile/useProfile', () => ({ useLoadedProfile: jest.fn() }));
jest.mock('@/features/club/clubRepository', () => ({ listClubs: jest.fn(), getClub: jest.fn(),getClubForManagement: jest.fn(), createClub: jest.fn(), deleteClub: jest.fn(), manageMember: jest.fn(), moderateClubGame: jest.fn() }));
jest.mock('@/hooks/useFocusedData', () => ({ useFocusedData: jest.fn() }));
jest.mock('@/components/ui/toast/ToastProvider', () => ({ useToast: () => jest.fn() }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: jest.fn() }) }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
jest.mock('@/styles', () => ({ ...jest.requireActual('@/styles'), useTheme: () => ({ colors: { inkSecondary: 'grey' } }) }));
let mockPanel: string | null = null;
let mockStateIndex = 0;
jest.mock('react', () => ({ ...jest.requireActual('react'),
  useState: (initial: unknown) => [mockStateIndex++ === 1 ? mockPanel : initial, jest.fn()],
  useRef: (initial: unknown) => ({ current: initial }), useCallback: (callback: unknown) => callback, useEffect: jest.fn(),
}));

const overview: ClubOverview = {
  club: { id: 'club', name: 'My Club', description: '', ecf_code: null, created_at: '', role: 'owner', status: 'approved', memberCount: 1 },
  members: [], events: [], games: [], reports: [{ shareId: 'game', reporterName: 'Member', reason: 'Review', hidden: false }],
};

function propsIn(node: ReactNode): Array<{ label?: string; onPress?: () => void; children?: ReactNode; accessibilityLabel?: string }> {
  return Children.toArray(node).flatMap(child => isValidElement<{ label?: string; onPress?: () => void; children?: ReactNode; accessibilityLabel?: string }>(child)
    ? [child.props, ...propsIn(child.props.children)] : []);
}
function hasBubbles(node: ReactNode): boolean {
  return Children.toArray(node).some(child => isValidElement<{ children?: ReactNode }>(child) && (child.type === ClubManagementBubbles || hasBubbles(child.props.children)));
}

beforeEach(() => {
  mockPanel = null; mockStateIndex = 0;
  jest.mocked(useLoadedProfile).mockReturnValue({ playerId: 'linked-player', ecfCode: '383735L' } as never);
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: { clubs: [overview.club], overview } }, reload: jest.fn() } as never);
});

test('personal club browsing hides creation, event posting and moderation even for an owner', () => {
  const switchMode = jest.fn();
  jest.mocked(useWorkspace).mockReturnValue({ mode: 'user', clubId: null, switchMode, selectClub: jest.fn() });
  const props = propsIn(ClubScreen({}));
  const labels = props.map(item => item.label);
  expect(labels).not.toContain('Create a club');
  expect(labels).not.toContain('Post an event');
  expect(labels).not.toContain('Remove from feed');
  expect(labels).not.toContain('Open club management');
  expect(switchMode).not.toHaveBeenCalled();
});

test('management dashboard keeps creation, invitation and destructive actions off the main page', () => {
  jest.mocked(useWorkspace).mockReturnValue({ mode: 'club', clubId: 'club', switchMode: jest.fn(), selectClub: jest.fn() });
  const screen = ClubScreen({ workspace: true });
  const labels = propsIn(screen).map(item => item.label);
  expect(labels).not.toContain('Create a club');
  expect(hasBubbles(screen)).toBe(true);
  expect(labels).not.toContain('Invite members');
  expect(labels).not.toContain('Remove from feed');
  expect(labels).not.toContain('Delete club');
  mockStateIndex = 0;
  expect(propsIn(ClubScreen({ workspace: true })).some(item => item.accessibilityLabel === 'Switch club, My Club')).toBe(true);
});

test('club options expose owner-only deletion and keep setup tucked into the menu', () => {
  mockPanel = 'options';
  jest.mocked(useWorkspace).mockReturnValue({ mode: 'club', clubId: 'club', switchMode: jest.fn(), selectClub: jest.fn() });
  const labels = propsIn(ClubScreen({ workspace: true })).map(item => item.label);
  expect(labels).toContain('Set up another club');
  expect(labels).toContain('Delete club');
  expect(labels).not.toContain('Leave club');
  mockStateIndex = 0;
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: { clubs: [overview.club], overview: { ...overview, club: { ...overview.club, role: 'admin' } } } }, reload: jest.fn() } as never);
  const adminLabels = propsIn(ClubScreen({ workspace: true })).map(item => item.label);
  expect(adminLabels).not.toContain('Delete club');
  expect(adminLabels).toContain('Leave club');
});

test('club switching is a dropdown sheet, not a list of chips on the dashboard', () => {
  jest.mocked(useWorkspace).mockReturnValue({ mode: 'club', clubId: 'club', switchMode: jest.fn(), selectClub: jest.fn() });
  const main = ClubScreen({ workspace: true });
  expect(Children.toArray(main.props.children).some(child => isValidElement(child) && child.type === ClubPicker)).toBe(false);
  mockPanel = 'picker'; mockStateIndex = 0;
  const picker = Children.toArray(ClubScreen({ workspace: true }).props.children).find(child => isValidElement(child) && child.type === ClubPicker);
  expect(isValidElement(picker)).toBe(true);
});

test('removed users can request again, while a legacy profile code without a linked player cannot join', () => {
  jest.mocked(useWorkspace).mockReturnValue({ mode: 'user', clubId: null, switchMode: jest.fn(), selectClub: jest.fn() });
  const club = { ...overview.club, role: 'member', status: 'removed' };
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: { clubs: [club], overview: { ...overview, club } } }, reload: jest.fn() } as never);
  const labels = propsIn(ClubScreen({})).map(item => item.label);
  expect(labels).toContain('Request to join');
  mockStateIndex = 0;
  jest.mocked(useLoadedProfile).mockReturnValue({ playerId: null, ecfCode: '383735L' } as never);
  const unlinked = propsIn(ClubScreen({})).map(item => item.label);
  expect(unlinked).toContain('Link ECF identity');
  expect(unlinked).not.toContain('Request to join');
});
