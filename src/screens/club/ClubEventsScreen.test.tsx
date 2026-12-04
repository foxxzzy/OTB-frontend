import {useEffect} from 'react';
jest.mock('@/hooks/useCurrentTime',()=>({useCurrentTime:()=>Date.now()}));
import { Children, isValidElement, type ReactNode } from 'react';
import { useFocusedData } from '@/hooks/useFocusedData';
import type { RootScreenProps } from '@/app/navigation/routes';
import { ClubEventsScreen } from './ClubEventsScreen';
import { setMyPlan } from '@/features/tournaments/tournamentRepository';
const mockNavigate = jest.fn();const mockParams=jest.fn();
let mockMode = 'club';

jest.mock('react', () => ({ ...jest.requireActual('react'), useEffect: jest.fn(), useState: (initial: unknown) => [initial, jest.fn()], useCallback: (callback: unknown) => callback }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate,setParams:mockParams }) }));
jest.mock('@/features/club/WorkspaceProvider', () => ({ useWorkspace: () => ({ mode: mockMode }) }));
jest.mock('@/hooks/useFocusedData', () => ({ useFocusedData: jest.fn() }));
jest.mock('@/lib/supabase/client', () => ({ supabase: {} }));
jest.mock('@/features/tournaments/tournamentRepository', () => ({ ...jest.requireActual('@/features/tournaments/tournamentRepository'), setMyPlan: jest.fn() }));
jest.mock('@/features/club/clubRepository', () => ({ getClub: jest.fn(), saveClubEvent: jest.fn(), cancelClubEvent: jest.fn() }));
jest.mock('@/components/ui/toast/ToastProvider', () => ({ useToast: () => jest.fn() }));
jest.mock('./components/ClubEventEditor', () => ({ ClubEventEditor: 'ClubEventEditor' }));
type Props = { children?: ReactNode; label?: string; tournament?: { id: string; name: string }; onPress?: () => void; onSave?: () => Promise<void>; badges?: string[] };
beforeEach(() => { mockMode = 'club'; jest.clearAllMocks(); });
function propsIn(node: ReactNode): Props[] {
  return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...propsIn(child.props.children)] : []);
}

test('the Post event shortcut opens the dedicated event editor in management', () => {
  jest.mocked(useFocusedData).mockReturnValueOnce({ state: { status: 'ready', data: { club: { role: 'owner', status: 'approved' }, events: [
    { id: 'event', name: 'Existing event', starts_at: '2030-11-10T19:30:00Z', ends_at: null, club_status: 'published', event_types: [], rating_systems: [], sections: [] },
  ] } }, reload: jest.fn() } as never).mockReturnValue({state:{status:'ready',data:new Map([['event',{saved:false,going:true}]])},reload:jest.fn()} as never);
  const props = propsIn(ClubEventsScreen({ route: { params: { clubId: 'club', create: true } } } as RootScreenProps<'ClubEvents'>));
  expect(props.some(item => item.label === 'Post event')).toBe(true);
  jest.mocked(useEffect).mock.calls[0][0]();
  expect(mockNavigate).toHaveBeenCalledWith('ClubEventEdit',{clubId:'club'});
});

test('personal club-event cards save through existing plans without exposing management actions', async () => {
  mockMode = 'user';
  jest.mocked(useFocusedData).mockReturnValueOnce({ state: { status: 'ready', data: { club: { role: 'owner', status: 'approved' },
    plans: new Map([['event', { saved: false, going: true }]]), events: [
      { id: 'event', name: 'Club night', starts_at: '2030-11-10T19:30:00Z', ends_at: null, club_status: 'published', club_visibility: 'members', event_types: [], rating_systems: [], sections: [], time_control: null },
    ] } }, reload: jest.fn() } as never).mockReturnValue({state:{status:'ready',data:new Map([['event',{saved:false,going:true}]])},reload:jest.fn()} as never);
  const nodes = propsIn(ClubEventsScreen({ route: { params: { clubId: 'club' } } } as RootScreenProps<'ClubEvents'>));
  await nodes.find(node => node.tournament?.id === 'event')!.onSave!();
  expect(setMyPlan).toHaveBeenCalledWith('event', { saved: true, going: true });
  expect(nodes.map(node => node.label)).not.toContain('Edit');
  expect(nodes.map(node => node.label)).not.toContain('Post event');
});

test('club events reuse the Discover card while preserving navigation and management actions', () => {
  jest.mocked(useFocusedData).mockReturnValueOnce({ state: { status: 'ready', data: { club: { role: 'owner', status: 'approved' }, events: [
    { id: 'event', name: 'Club night', starts_at: '2030-11-10T19:30:00Z', ends_at: null, club_status: 'published', club_visibility: 'members',
      event_types: [], rating_systems: [], sections: [], time_control: null },
  ] } }, reload: jest.fn() } as never).mockReturnValue({state:{status:'ready',data:new Map([['event',{saved:false,going:true}]])},reload:jest.fn()} as never);
  const nodes = propsIn(ClubEventsScreen({ route: { params: { clubId: 'club' } } } as RootScreenProps<'ClubEvents'>));
  const card = nodes.find(node => node.tournament?.id === 'event')!;
  expect(card.tournament?.name).toBe('Club night'); expect(card.badges).toEqual(['Members only']);
  card.onPress!(); expect(mockNavigate).toHaveBeenCalledWith('Tournament', { tournamentId: 'event' });
  expect(nodes.map(node=>node.label)).not.toEqual(expect.arrayContaining(['Edit','Cancel event']));
  expect(nodes.map(node=>node.label)).toContain('Post event');
});
