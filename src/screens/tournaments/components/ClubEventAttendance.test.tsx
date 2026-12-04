jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
import { Children, isValidElement, type ReactNode } from 'react';
import { useFocusedData } from '@/hooks/useFocusedData';
import { getClubEventAttendance } from '@/features/club/clubRepository';
import { ClubPlayerRow } from '@/features/club/components/ClubPlayerRow';
import { ClubEventAttendance } from './ClubEventAttendance';
import { EventMembershipWarning } from '@/features/ecf/components/MembershipNotice';

jest.mock('react', () => ({ ...jest.requireActual('react'), useCallback: (callback: unknown) => callback }));
jest.mock('@/hooks/useFocusedData', () => ({ useFocusedData: jest.fn() }));
jest.mock('@/features/club/clubRepository', () => ({ getClubEventAttendance: jest.fn() }));
type Props = { children?: ReactNode; label?: string; variant?:string;onPress?: () => void;onRetry?:()=>void };
function propsIn(node: ReactNode): Props[] {
  return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...propsIn(child.props.children)] : []);
}
const player = { id: 'player', name: 'Alice', response: 'going', ratings: { standard: 1842, rapid: null, blitz: null } } as const;
beforeEach(() => jest.clearAllMocks());
test('at-risk attendees are grouped under Maybe and excluded from the displayed Going count',()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{response:'going',attendance:{goingCount:1,atRiskCount:1,canManage:true,canViewPlayers:true,players:[{...player,mayWithdraw:true}]}}},reload:jest.fn()} as never);
 const nodes=propsIn(ClubEventAttendance({clubId:'club',eventId:'event',response:'going'}));
 expect(nodes.some(node=>node.children==='Attendance')).toBe(true);
 expect(nodes.some(node=>String(node.children).includes('Everyone still counts'))).toBe(false);
 expect(nodes.some(node=>node.children==='0 going · 1 maybe')).toBe(true);
});

test('a personal member sees the going count and clear prompt before joining', () => {
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: { response: null,
    attendance: { goingCount: 1, canManage: false, canViewPlayers: false, players: [] } } }, reload: jest.fn() } as never);
  const section = ClubEventAttendance({ clubId: 'club', eventId: 'event', response: null });
  expect(propsIn(section).some(item => item.children === 'Choose Going or Maybe to see players and their ratings.')).toBe(true);
  expect(propsIn(section).some(item => item.children?.toString().includes('1 going'))).toBe(true);
});

test('admins see player ratings without RSVPing, and unavailable ratings stay unknown', () => {
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: { response: null,
    attendance: { goingCount: 1, canManage: true, canViewPlayers: true, players: [player] } } }, reload: jest.fn() } as never);
  const section = ClubEventAttendance({ clubId: 'club', eventId: 'event', response: null });
  expect(propsIn(section).some(item=>item.children?.toString().includes('means unavailable'))).toBe(false);
  // Walk fragment children to find the player row without a renderer dependency.
  const find = (nodes: ReactNode): ReactNode => Children.toArray(nodes).map(child => isValidElement<{ children?: ReactNode }>(child)
    ? child.type === ClubPlayerRow ? child : find(child.props.children) : null).find(Boolean);
  const row = find(section);
  expect(isValidElement(row)).toBe(true);
  if (isValidElement<{ ratings: typeof player.ratings; detail: string }>(row)) {
    expect(row.props.ratings).toEqual({ standard: 1842, rapid: null, blitz: null });
    expect(row.props.detail).toBeUndefined();
  }
});
test('empty attendance and maybe groups have no sections or placeholder copy', () => {
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{response:null,attendance:{goingCount:0,canManage:true,canViewPlayers:true,players:[]}}},reload:jest.fn()} as never);
  expect(propsIn(ClubEventAttendance({clubId:'club',eventId:'event',response:null}))).toHaveLength(0);
});
test('a maybe-only event has a Maybe group and zero Going', () => {
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{response:null,attendance:{goingCount:0,canManage:true,canViewPlayers:true,players:[{...player,response:'maybe'}]}}},reload:jest.fn()} as never);
  const nodes=propsIn(ClubEventAttendance({clubId:'club',eventId:'event',response:null}));
  expect(nodes.some(item=>item.children==='0 going · 1 maybe')).toBe(true);
  expect(nodes.some(item=>item.children?.toString().includes('Maybe'))).toBe(true);
});

test('changing RSVP loads fresh attendance and never shows a stale previous-response list', async () => {
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: { response: null,
    attendance: { goingCount: 1, canManage: false, canViewPlayers: false, players: [] } } }, reload: jest.fn() } as never);
  const section = ClubEventAttendance({ clubId: 'club', eventId: 'event', response: 'going' });
  expect(propsIn(section).some(item => item.variant === 'members')).toBe(true);
  expect(propsIn(section).some(item => item.children === 'Loading players…')).toBe(false);
  await jest.mocked(useFocusedData).mock.calls[0][0]();
  expect(getClubEventAttendance).toHaveBeenCalledWith('club', 'event',undefined);
});

test('an attendance failure can be retried without hiding event details', () => {
  const reload = jest.fn();
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'error', message: 'Offline' }, reload } as never);
  propsIn(ClubEventAttendance({ clubId: 'club', eventId: 'event', response: null })).find(item => item.onRetry !== undefined)!.onRetry!();
  expect(reload).toHaveBeenCalledTimes(1);
});

test('Going and Maybe are separate sections, and legacy declined responses are never displayed', () => {
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: { response: 'going', attendance: {
    goingCount: 1, canManage: true, canViewPlayers: true, players: [player, { ...player, id: 'maybe', name: 'Maybe player', response: 'maybe' },
      { ...player, id: 'declined', name: 'Declined player', response: 'declined' }],
  } } }, reload: jest.fn() } as never);
  const props = propsIn(ClubEventAttendance({ clubId: 'club', eventId: 'event', response: 'going' }));
  expect(props.some(item => item.children?.toString().includes('Maybe'))).toBe(true);
  const names = props.map(item => (item as { name?: string }).name).filter(Boolean);
  expect(names).toEqual(['Alice', 'Maybe player']);
});

test('admin attendance renders the server’s event-date expiry warning under a going player', () => {
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: { response: null, attendance: {
    goingCount: 1, canManage: true, canViewPlayers: true, players: [{ ...player, membershipWarning: 'expires_before_event', membership: { dueDate: '2026-11-30', category: 'GOLD', checkedAt: null } }],
  } } }, reload: jest.fn() } as never);
  const find = (node: ReactNode): ReactNode => Children.toArray(node).map(child => isValidElement<{ children?: ReactNode }>(child)
    ? child.type === EventMembershipWarning ? child : find(child.props.children) : null).find(Boolean);
  const warning = find(ClubEventAttendance({ clubId: 'club', eventId: 'event', response: null }));
  expect(isValidElement(warning)).toBe(true);
  if (isValidElement<{ warning: string }>(warning)) expect(warning.props.warning).toBe('expires_before_event');
});

test('mixed attendance lists each person once under the right heading, without per-person withdrawal copy',()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{response:null,attendance:{goingCount:2,atRiskCount:1,canManage:true,canViewPlayers:true,players:[player,{...player,id:'risk',name:'Bob',mayWithdraw:true},{...player,id:'maybe',name:'Carol',response:'maybe'}]}}},reload:jest.fn()} as never);
 const nodes=propsIn(ClubEventAttendance({clubId:'club',eventId:'event',response:null}));
 expect(nodes.some(n=>n.children==='1 going · 2 maybe')).toBe(true);
 const order=nodes.flatMap(n=>typeof n.children==='string' && ['Going','Maybe'].includes(n.children)?[n.children]:(n as {name?:string}).name?[(n as {name:string}).name]:[]);
 expect(order).toEqual(['Going','Alice','Maybe','Bob','Carol']);
 expect(nodes.some(n=>String(n.children).includes('May withdraw'))).toBe(false);
});
