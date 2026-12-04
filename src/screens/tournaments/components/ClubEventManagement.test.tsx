import { Children, isValidElement, type ReactNode } from 'react';
import { useWorkspace } from '@/features/club/WorkspaceProvider';
import { deleteClubEvent, restoreClubEvent } from '@/features/club/clubRepository';
import type { Tournament } from '@/features/tournaments/tournamentTypes';
import { ClubEventManagement } from './ClubEventManagement';

jest.mock('@/features/club/WorkspaceProvider', () => ({ useWorkspace: jest.fn() }));
jest.mock('@/features/club/clubRepository', () => ({ deleteClubEvent: jest.fn(), restoreClubEvent:jest.fn(),cancelClubEvent:jest.fn() }));
jest.mock('@/screens/club/components/ClubEventEditor', () => ({ ClubEventEditor: 'ClubEventEditor' }));
jest.mock('@/components/ui/toast/ToastProvider', () => ({ useToast: () => jest.fn() }));
const mockBack = jest.fn();const mockNavigate=jest.fn();
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ canGoBack: () => true, goBack: mockBack,navigate:mockNavigate }) }));
let mockPanel: 'cancel'|'restore'|'delete'|null=null;
let mockIndex = 0;
jest.mock('react', () => ({ ...jest.requireActual('react'),
  useState: (initial: unknown) => [mockIndex++ === 0 ? mockPanel : initial, jest.fn()],
  useRef: (initial: unknown) => ({ current: initial }),
}));
type Props = { children?: ReactNode; label?: string; onPress?: () => Promise<void>; onSave?: (input: unknown) => Promise<void>; event?: { address?: string; member_entry_fee_pence?: number; entry_fee_pence?: number } };
function propsIn(node: ReactNode): Props[] {
  return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...propsIn(child.props.children)] : []);
}
const tournament: Tournament = { id: 'event', clubId: 'club', canManage: true, name: 'Club night', startsAt: '2026-11-10T19:30:00Z', endsAt: null,
  address: 'High Street', memberEntryFeePence: 0, entryFeePence: 550, clubVisibility: 'public', venue: 'Hall',
  rounds: null, timeControl: null, type: null, ratingSystems: [], entriesCloseOn: null, organiser: null, entryUrl: null, sourceUrl: null, sections: [] };
beforeEach(() => { jest.clearAllMocks(); mockPanel = null; mockIndex = 0; jest.mocked(useWorkspace).mockReturnValue({ mode: 'club' } as never); });

test('event details offer editing/deletion to managers in club mode only', () => {
  const props = propsIn(ClubEventManagement({ tournament, onSaved: jest.fn() }));
  expect(props.some(item => item.label === 'Edit event')).toBe(true);
  expect(props.some(item => item.label === 'Delete event')).toBe(true);
  mockIndex = 0;
  expect(ClubEventManagement({ tournament: { ...tournament, canManage: false }, onSaved: jest.fn() })).toBeNull();
  mockIndex = 0; jest.mocked(useWorkspace).mockReturnValue({ mode: 'user' } as never);
  expect(ClubEventManagement({ tournament, onSaved: jest.fn() })).toBeNull();
});

test('editing opens the dedicated editor with the original event and club IDs',()=>{
  const props=propsIn(ClubEventManagement({tournament,onSaved:jest.fn()}));
  awaitPress(props.find(item=>item.label==='Edit event')!);
  expect(mockNavigate).toHaveBeenCalledWith('ClubEventEdit',{clubId:'club',eventId:'event'});
});
function awaitPress(props:Props){void props.onPress!();}
test('cancelled events expose reversible restoration using the original ID',async()=>{
  mockPanel='restore';const saved=jest.fn();
  const props=propsIn(ClubEventManagement({tournament:{...tournament,cancelled:true},onSaved:saved}));
  expect(props.some(item=>item.label==='Restore event')).toBe(true);
  await props.find(item=>item.label==='Confirm restoration')!.onPress!();
  expect(restoreClubEvent).toHaveBeenCalledWith('club','event');expect(saved).toHaveBeenCalledTimes(1);
});

test('deletion is confirmed inside event details and duplicate presses share one request', async () => {
  mockPanel = 'delete';
  const button = propsIn(ClubEventManagement({ tournament, onSaved: jest.fn() })).find(item => item.label === 'Delete event permanently')!;
  await Promise.all([button.onPress!(), button.onPress!()]);
  expect(deleteClubEvent).toHaveBeenCalledTimes(1);
  expect(deleteClubEvent).toHaveBeenCalledWith('club', 'event');
  expect(mockBack).toHaveBeenCalledTimes(1);
});

test('recurring occurrences expose date exceptions and series management, with no permanent deletion',()=>{
 const nodes=propsIn(ClubEventManagement({tournament:{...tournament,seriesId:'series',occurrenceLocal:'2027-04-05T19:30:00',startsAt:'2027-04-05T18:30:00Z'},onSaved:jest.fn()}));
 expect(nodes.some(p=>p.label==='Delete event')).toBe(false);
 void nodes.find(p=>p.label==='Manage recurring series')!.onPress!();
 expect(mockNavigate).toHaveBeenCalledWith('ClubEventSeries',{seriesId:'series'});
});
