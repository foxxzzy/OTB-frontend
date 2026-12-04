jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
import {type ReactNode} from 'react';
import {View as MockView} from 'react-native';
import {render, screen, fireEvent, act, within, waitFor} from '@testing-library/react-native';
import {FixtureScreen} from './FixtureScreen';
import {ThemeProvider} from '@/styles/ThemeProvider';
import type {RootScreenProps} from '@/app/navigation/routes';
import {getFixture, setFixtureAvailability, deleteFixture, respondToFixture} from '@/features/club/fixtureRepository';
import {fixtureData, fixtureAvailability, fixtureAssignment, fixtureDetail} from '@/testSupport/fixtureData';
import type {FixtureDetail} from '@/features/club/fixtureTypes';
const mockNavigation = {navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true, replace: jest.fn()};
let mockMode = 'user', detail: FixtureDetail, sequence = 0;
jest.mock('@react-navigation/native', () => ({useNavigation: () => mockNavigation, useFocusEffect: (callback: () => void) => jest.requireActual('react').useEffect(callback, [callback])}));
jest.mock('@/features/club/WorkspaceProvider', () => ({useWorkspace: () => ({mode: mockMode})}));
jest.mock('@/components/layout/Screen', () => ({Screen: ({header, children}: {header?: ReactNode; children: ReactNode}) => <MockView>{header}{children}</MockView>}));
jest.mock('@/components/layout/ScreenHeader', () => ({ScreenHeader: ({actions}: {actions?: ReactNode}) => <MockView>{actions}</MockView>}));
jest.mock('@/components/ui/BottomSheet', () => ({BottomSheet: ({visible, children}: {visible: boolean; children: ReactNode}) => visible ? <MockView>{children}</MockView> : null}));
jest.mock('@/components/ui/toast/ToastProvider', () => ({useToast: () => jest.fn()}));
jest.mock('@/features/club/fixtureRepository', () => ({getFixture: jest.fn(), setFixtureAvailability: jest.fn(), deleteFixture: jest.fn(), respondToFixture: jest.fn()}));
jest.mock('@/features/club/schedulingRepository', () => ({switchCommitment: jest.fn()}));
function show(params: Partial<RootScreenProps<'Fixture'>['route']['params']> = {}) {
 return render(<ThemeProvider><FixtureScreen {...{route: {params: {fixtureId: 'fixture', ...params}}, navigation: mockNavigation} as unknown as RootScreenProps<'Fixture'>}/></ThemeProvider>);
}
const press = async (name: string) => {await fireEvent.press(await screen.findByRole('button', {name}));};
beforeEach(() => {
 jest.useFakeTimers({now: new Date('2030-06-01T12:00:00Z')});jest.clearAllMocks();mockMode = 'user';sequence = 0;detail = fixtureDetail();
 jest.mocked(getFixture).mockImplementation(async () => ({...detail, fixture: {...detail.fixture}}));
 jest.mocked(setFixtureAvailability).mockImplementation(async (_, response, round) => {const version = `2029-01-01T02:00:0${++sequence}Z`;detail = {...detail, fixture: {...detail.fixture, availability: fixtureAvailability(response, version, round), updated_at: version}};});
 jest.mocked(deleteFixture).mockResolvedValue(undefined);
});
afterEach(() => jest.useRealTimers());

test('overview shows home/away teams, local start time and available fixture metadata', async () => {
 detail = fixtureDetail(fixtureData({is_home: false}));const tree = await show();await screen.findByText('Your availability');
 expect(within(screen.getByTestId('fixture-home-team')).getByText('Richmond A')).toBeTruthy();expect(within(screen.getByTestId('fixture-away-team')).getByText('Kingston A')).toBeTruthy();
 expect(screen.getByText(/19:30/)).toBeTruthy();expect(screen.getByText('Test League · Division 1 · 2030')).toBeTruthy();expect(screen.getByText('Kingston Club')).toBeTruthy();expect(screen.getByText('4 boards · About 240 minutes')).toBeTruthy();
 expect(screen.getByRole('header', {name: 'Your availability'})).toBeTruthy();expect(screen.getByRole('header', {name: 'Team lineup'})).toBeTruthy();await tree.unmount();
});

test('availability persists, is independent of selection and loads correctly after reopening', async () => {
 const tree = await show();await screen.findByText('Can you play in this fixture?');await fireEvent.press(screen.getByRole('radio', {name: 'Available'}));
 await screen.findByText("You're marked as available.");expect(screen.getByText("The captain hasn't selected the team yet.")).toBeTruthy();expect(screen.queryByText('Selected for the team.')).toBeNull();
 await waitFor(() => expect(getFixture).toHaveBeenCalledTimes(2));await tree.unmount();
 const reopened = await show();await screen.findByText("You're marked as available.");expect(screen.getByRole('radio', {name: 'Available'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true}));expect(setFixtureAvailability).toHaveBeenCalledTimes(1);await reopened.unmount();
});

test('a poll started before saving is cancelled and cannot replace the newer response', async () => {
 detail = fixtureDetail(fixtureData({availability: fixtureAvailability('available')}));const tree = await show();await screen.findByText("You're marked as available.");
 let finish!:(data: FixtureDetail) => void;let oldSignal!: AbortSignal;const old = {...detail, fixture: {...detail.fixture}};
 jest.mocked(getFixture).mockImplementationOnce(async (_, signal) => {oldSignal = signal!;return new Promise(resolve => {finish = resolve;});});
 await act(() => jest.advanceTimersByTimeAsync(20_000));expect(getFixture).toHaveBeenCalledTimes(2);
 await fireEvent.press(screen.getByRole('radio', {name: 'Unavailable'}));await screen.findByText("You're marked as unavailable.");
 await waitFor(() => expect(getFixture).toHaveBeenCalledTimes(3));expect(oldSignal.aborted).toBe(true);
 await act(async () => finish(old));expect(screen.getByRole('radio', {name: 'Unavailable'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true}));expect(screen.queryByText("You're marked as available.")).toBeNull();await tree.unmount();
});

test('lineup changes use the existing poll and keep confirmation separate from availability', async () => {
 detail = fixtureDetail(fixtureData({availability: fixtureAvailability('available')}));const tree = await show();await screen.findByText("The captain hasn't selected the team yet.");
 const selected = fixtureAssignment({confirmation_requested_at: '2030-06-01T12:00:00Z'});
 detail = fixtureDetail({...detail.fixture, workflow_stage: 'confirmation', selection: selected}, [selected]);
 await act(() => jest.advanceTimersByTimeAsync(20_000));await screen.findByText('Selected for the team.');
 expect(screen.queryByText('Your availability')).toBeNull();expect(screen.queryByText("You're marked as available.")).toBeNull();expect(screen.getByText('Your board: 2 · White')).toBeTruthy();expect(screen.getByRole('button', {name: 'Confirm'})).toBeTruthy();expect(screen.queryByRole('radio', {name: 'Unavailable'})).toBeNull();expect(screen.queryByText('Lineup confirmed')).toBeNull();
 await tree.unmount();
});

test('provisional and fully confirmed lineups use persisted assignment/readiness states', async () => {
 const selected = fixtureAssignment();detail = fixtureDetail(fixtureData({workflow_stage: 'selection', selection: selected}), [selected]);
 const tree = await show();await screen.findByText('Provisional lineup · confirmation has not been requested');expect(screen.queryByText('Your availability')).toBeNull();expect(screen.queryByText('Lineup confirmed')).toBeNull();expect(screen.queryByRole('button', {name: 'Confirm'})).toBeNull();
 const confirmed = fixtureAssignment({response: 'confirmed', confirmation_requested_at: '2030-06-01T12:00:00Z'});
 detail = fixtureDetail({...detail.fixture, workflow_stage: 'confirmation', expected_boards: 1, selection: confirmed, readiness: {state: 'complete', requiredBoards: 1, confirmedBoards: 1, missingBoards: [], reasons: []}}, [confirmed]);
 await act(() => jest.advanceTimersByTimeAsync(20_000));await screen.findByText('Lineup confirmed');expect(screen.getByText('Your place is confirmed.')).toBeTruthy();await tree.unmount();
});

test('Not selected is shown only for an explicit captain decision, never from availability alone', async () => {
 detail = fixtureDetail(fixtureData({availability: fixtureAvailability('unavailable')}), [fixtureAssignment({profile_id: 'other', name: 'Another Player'})]);
 const tree = await show();await screen.findByText('The captain is arranging the team.');expect(screen.queryByText('Not selected.')).toBeNull();
 detail = {...detail, fixture: {...detail.fixture, invitation: {...detail.fixture.invitation!, selection_status: 'not_selected'}}};
 await act(() => jest.advanceTimersByTimeAsync(20_000));await screen.findByText('Not selected.');expect(screen.getByText("You're marked as unavailable.")).toBeTruthy();await tree.unmount();
});

test('captains keep editing and confirmed deletion in fixture options using the existing ID/version', async () => {
 mockMode = 'club';detail = fixtureDetail(fixtureData({canManage: true}));const tree = await show();await screen.findByText('Your availability');
 await press('Fixture options');await press('Edit fixture');expect(mockNavigation.navigate).toHaveBeenCalledWith('FixtureEdit', {clubId: 'club', fixtureId: 'fixture'});
 await press('Fixture options');await press('Delete fixture');expect(deleteFixture).not.toHaveBeenCalled();await press('Delete fixture permanently');await waitFor(() => expect(deleteFixture).toHaveBeenCalledWith(expect.objectContaining({id: 'fixture', updated_at: detail.fixture.updated_at})));expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);await tree.unmount();
});

test('ordinary members and personal views cannot expose captain controls by changing the route flag', async () => {
 const member = await show({manage: true});await screen.findByText('Your availability');await press('Fixture options');expect(screen.queryByText('Edit fixture')).toBeNull();expect(screen.queryByText('Delete fixture')).toBeNull();expect(screen.getByText('Report')).toBeTruthy();expect(screen.queryByText('Captain management')).toBeNull();await member.unmount();
 detail = fixtureDetail(fixtureData({canManage: true}));const personal = await show();await screen.findByText('Your availability');await press('Fixture options');expect(screen.queryByText('Edit fixture')).toBeNull();expect(screen.queryByText('Delete fixture')).toBeNull();expect(screen.getByText('Report')).toBeTruthy();await personal.unmount();
 const captain = await show({manage: true});await screen.findByRole('button', {name: 'Fixture options'});await captain.unmount();
});

test('respond notifications keep a captain in their personal response view inside the club workspace', async () => {
 mockMode = 'club';detail = fixtureDetail(fixtureData({canManage: true}));const tree = await show({respond: true});await screen.findByText('Can you play in this fixture?');await press('Fixture options');expect(screen.queryByText('Edit fixture')).toBeNull();expect(screen.queryByText('Delete fixture')).toBeNull();expect(screen.getByText('Report')).toBeTruthy();expect(screen.getByRole('radio', {name: 'Available'})).toBeEnabled();await tree.unmount();
});

test('missing optional metadata shows a clear overview without fabricated boards or duration', async () => {
 detail = fixtureDetail(fixtureData({competition: null, division: null, season: null, expected_boards: null, duration_minutes: 0, starts_at: null, venue: null, address: null}));
 const tree = await show();await screen.findByText('Venue to be confirmed');expect(screen.getByText(/Time to be confirmed/)).toBeTruthy();expect(screen.queryByText(/About 0/)).toBeNull();expect(screen.queryByText(/undefined|NaN/)).toBeNull();await tree.unmount();
});

test('failed fixture loading exposes a retry error and no availability submission controls', async () => {
 jest.mocked(getFixture).mockRejectedValueOnce(Error('Unavailable'));const tree = await show();await screen.findByText('Couldn’t load fixture.');expect(screen.getByRole('button', {name: 'Retry'})).toBeTruthy();expect(screen.queryByRole('radio', {name: 'Available'})).toBeNull();expect(setFixtureAvailability).not.toHaveBeenCalled();expect(respondToFixture).not.toHaveBeenCalled();await tree.unmount();
});

test('manual-player confirmation is not mistaken for an unpublished app-player request', async () => {
 const manual = fixtureAssignment({profile_id: null, name: 'Visiting Player', manual_name: 'Visiting Player', board: 1, response: 'confirmed', captain_confirmed_at: '2030-06-01T11:00:00Z'});
 detail = fixtureDetail(fixtureData({workflow_stage: 'confirmation', expected_boards: 1, readiness: {state: 'complete', requiredBoards: 1, confirmedBoards: 1, missingBoards: [], reasons: []}}), [manual]);
 const tree = await show();await screen.findByText('Lineup confirmed');expect(screen.getByText('No board assigned to you.')).toBeTruthy();expect(screen.queryByText(/Provisional lineup/)).toBeNull();expect(screen.queryByText('Selected for the team.')).toBeNull();await tree.unmount();
});

it.each(['awaiting', 'confirmed', 'declined'] as const)('a retained %s assignment hides availability while keeping selection actions', async response => {
 const selection = fixtureAssignment({response, confirmation_requested_at: '2030-06-01T11:00:00Z'});
 detail = fixtureDetail(fixtureData({workflow_stage: 'confirmation', selection, availability: fixtureAvailability('available')}), [selection]);
 const tree = await show();await screen.findByText('Your board: 2 · White');
 expect(screen.queryByRole('header', {name: 'Your availability'})).toBeNull();expect(screen.queryByRole('radio', {name: 'Available'})).toBeNull();expect(screen.queryByRole('radio', {name: 'Unavailable'})).toBeNull();
 expect(screen.getByRole('button', {name: response === 'confirmed' ? 'Withdraw from fixture' : 'Confirm'})).toBeTruthy();expect(setFixtureAvailability).not.toHaveBeenCalled();await tree.unmount();
});

test('removal from the lineup restores the saved availability and existing reply rules', async () => {
 const selection = fixtureAssignment({response: 'confirmed', confirmation_requested_at: '2030-06-01T11:00:00Z'});
 detail = fixtureDetail(fixtureData({workflow_stage: 'confirmation', selection, availability: fixtureAvailability('available')}), [selection]);
 const tree = await show();await screen.findByText('Your place is confirmed.');expect(screen.queryByText('Your availability')).toBeNull();
 detail = fixtureDetail({...detail.fixture, workflow_stage: 'availability', selection: null}, []);
 await act(() => jest.advanceTimersByTimeAsync(20_000));await screen.findByRole('header', {name: 'Your availability'});
 expect(screen.getByRole('radio', {name: 'Available'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true}));expect(screen.getByRole('radio', {name: 'Unavailable'})).toBeEnabled();expect(screen.queryByRole('button', {name: 'Withdraw from fixture'})).toBeNull();await tree.unmount();
});
