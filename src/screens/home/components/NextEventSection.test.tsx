import { Children, isValidElement, type ReactNode } from 'react';
import { useFocusedData } from '@/hooks/useFocusedData';
import type { UpcomingTournament } from '@/features/tournaments/tournamentTypes';
import type { LeagueFixture } from '@/features/club/fixtureTypes';
import { NextEventSection } from './NextEventSection';
jest.mock('@/hooks/useCurrentTime',()=>({useCurrentTime:()=>Date.now()}));
import { UpcomingScreen } from '../UpcomingScreen';
import {listMyClubTournaments,listMyPlannedTournaments} from '@/features/tournaments/tournamentRepository';
import {listMyFixtures} from '@/features/club/fixtureRepository';

const mockNavigate = jest.fn();
jest.mock('react', () => ({ ...jest.requireActual('react'), useEffect: jest.fn(), useState: (initial: unknown) => [initial, jest.fn()] }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate }) }));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:jest.requireActual('@/styles/colors').darkColors})}));
jest.mock('@/hooks/useFocusedData', () => ({ useFocusedData: jest.fn() }));
jest.mock('@/lib/supabase/client',()=>({supabase:{}}));
jest.mock('@/features/tournaments/tournamentRepository', () => ({...jest.requireActual('@/features/tournaments/tournamentRepository'),listMyClubTournaments:jest.fn(),listMyPlannedTournaments:jest.fn()}));
jest.mock('@/features/club/fixtureRepository', () => ({ listMyFixtures: jest.fn() }));
jest.mock('./UpcomingListItem', () => ({ UpcomingListItem: 'UpcomingListItem' }));
jest.mock('@/components/layout/Screen', () => ({ Screen: 'Screen' }));
jest.mock('@/components/layout/ScreenHeader', () => ({ ScreenHeader: 'ScreenHeader' }));
type Props = { children?: ReactNode; label?: string; onPress?: () => void;onRetry?:()=>void; action?:{label:string;onPress:()=>void}; item?: { key: string } };
function props(node: ReactNode): Props[] { return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...props(child.props.children)] : []); }
const events = Array.from({ length: 4 }, (_, i) => ({ tournament: { id: `event-${i}`, startsAt: `2030-11-0${i + 1}T10:00:00Z` }, plan: { saved: true, going: false } })) as UpcomingTournament[];
const fixture = { id: 'fixture', starts_at: '2030-11-01T09:00:00Z', status: 'scheduled', selection: { response: 'confirmed' } } as LeagueFixture;
test('Home renders the closest three across both sources and an exact remainder link', () => {
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: events }, reload: jest.fn() } as never);
  const nodes = props(NextEventSection({ fixtures: [fixture] }));
  expect(nodes.flatMap(p => p.item ? [p.item.key] : [])).toEqual(['fixture:fixture', 'event:event-0', 'event:event-1']);
  nodes.find(p => p.label === '2 more upcoming')!.onPress!();
  expect(mockNavigate).toHaveBeenCalledWith('Upcoming');
});
test('the full Upcoming screen retains the whole chronological list', () => {
  jest.mocked(useFocusedData).mockImplementation(load=>({state:{status:'ready',data:load===listMyFixtures?[fixture]:events},reload:jest.fn()}) as never);
  const list = UpcomingScreen().props.children;
  expect(list.props.data).toHaveLength(5);
  expect(list.props.data.map((item: { key: string }) => item.key)).toEqual(['fixture:fixture', 'event:event-0', 'event:event-1', 'event:event-2', 'event:event-3']);
});
test('successfully empty upcoming data keeps the calendar button available',()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:[]},reload:jest.fn()} as never);
 const section=NextEventSection();expect(JSON.stringify(section)).toContain('Nothing scheduled yet');
 props(section).find(p=>p.action?.label==='View calendar')!.action!.onPress();
 expect(mockNavigate).toHaveBeenLastCalledWith('Upcoming');
});
test.each([{status:'loading'},{status:'error',message:'Events offline'}])('upcoming $status does not masquerade as an empty schedule',state=>{
 const reload=jest.fn();jest.mocked(useFocusedData).mockReturnValue({state,reload} as never);
 const section=NextEventSection();expect(section).not.toBeNull();
 if(state.status==='error'){props(section).find(p=>p.onRetry!==undefined)!.onRetry!();expect(reload).toHaveBeenCalled();}
 else expect(JSON.stringify(section)).toContain('Loading upcoming events');
});

test('a failed club service keeps personal upcoming events and never claims the schedule is empty',()=>{
 jest.mocked(useFocusedData).mockImplementation(load=>({state:load===listMyClubTournaments?{status:'error',message:'Unavailable'}:{status:'ready',data:events},reload:jest.fn()}) as never);
 const section=NextEventSection();expect(props(section).filter(p=>p.item)).toHaveLength(3);expect(JSON.stringify(section)).not.toContain('Nothing scheduled yet');
});
