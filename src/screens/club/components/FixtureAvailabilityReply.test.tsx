import {render, screen, fireEvent, act, waitFor} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {lightColors} from '@/styles/colors';
import {AppError} from '@/lib/network/errors';
import {setFixtureAvailability} from '@/features/club/fixtureRepository';
import {fixtureData, fixtureAvailability, fixtureAssignment} from '@/testSupport/fixtureData';
import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {FixtureAvailabilityReply} from './FixtureAvailabilityReply';

jest.mock('@react-navigation/native', () => ({useNavigation: () => ({navigate: jest.fn()})}));
jest.mock('@/features/club/fixtureRepository', () => ({setFixtureAvailability: jest.fn()}));
const changed = jest.fn();
const element = (fixture: LeagueFixture, showClosed = false) => <ThemeProvider><FixtureAvailabilityReply fixture={fixture} onChanged={changed} showClosed={showClosed}/></ThemeProvider>;
beforeEach(() => {jest.clearAllMocks(); changed.mockResolvedValue(undefined); jest.mocked(setFixtureAvailability).mockResolvedValue(undefined);});

it.each([
 [null, 'Can you play in this fixture?', "Let your captain know whether you're available."],
 ['available', "You're marked as available.", 'The captain can now consider you for the team.'],
 ['unavailable', "You're marked as unavailable.", 'The captain knows you cannot play this fixture.'],
] as const)('renders the confirmed %s response, contextual copy and distinct checked control', async (response, title, detail) => {
 const tree = await render(element(fixtureData({availability: response ? fixtureAvailability(response) : null})));
 expect(screen.getByText(title)).toBeTruthy();expect(screen.getByText(detail)).toBeTruthy();
 for (const label of ['Available', 'Unavailable']) {
  const selected = label.toLowerCase() === response, control = screen.getByRole('radio', {name: label});
  expect(control).toHaveProp('accessibilityState', expect.objectContaining({checked: selected}));expect(control).toHaveStyle({borderWidth: selected ? 2 : 1, borderColor: selected ? lightColors.copper : lightColors.hairline, backgroundColor: selected ? lightColors.copperTint : lightColors.surface});
  expect(screen.queryByTestId(`fixture-${label.toLowerCase()}-check`) !== null).toBe(selected);
 }
 await tree.unmount();
});

test('does not announce success until the backend acknowledges, prevents duplicates, then confirms the saved response', async () => {
 let finish!:(value: unknown) => void;jest.mocked(setFixtureAvailability).mockImplementationOnce(() => new Promise(resolve => {finish = resolve;}));
 const tree = await render(element(fixtureData()));
 await fireEvent.press(screen.getByRole('radio', {name: 'Available'}));
 expect(screen.getByText('Saving availability…')).toBeTruthy();expect(screen.getByText('Can you play in this fixture?')).toBeTruthy();expect(screen.getByRole('radio', {name: 'Available'})).toHaveProp('accessibilityState', expect.objectContaining({checked: false, disabled: true}));
 expect(screen.queryByText("You're marked as available.")).toBeNull();
 await fireEvent.press(screen.getByRole('radio', {name: 'Unavailable'}));await fireEvent.press(screen.getByRole('radio', {name: 'Available'}));expect(setFixtureAvailability).toHaveBeenCalledTimes(1);
 await act(async () => finish(undefined));
 expect(screen.getByText("You're marked as available.")).toBeTruthy();expect(screen.getByText('Availability saved.')).toBeTruthy();expect(screen.queryByText('Saving availability…')).toBeNull();expect(changed).toHaveBeenCalledTimes(1);
 expect(setFixtureAvailability).toHaveBeenCalledWith('fixture', 'available', 1);await tree.unmount();
});

test('failed persistence keeps the previous confirmed selection and allows changing it again', async () => {
 const tree = await render(element(fixtureData({availability: fixtureAvailability('available')})));
 jest.mocked(setFixtureAvailability).mockRejectedValueOnce(new AppError('server'));
 await fireEvent.press(screen.getByRole('radio', {name: 'Unavailable'}));await screen.findByRole('alert');
 expect(screen.getByRole('radio', {name: 'Available'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true}));expect(screen.getByRole('radio', {name: 'Unavailable'})).toHaveProp('accessibilityState', expect.objectContaining({checked: false}));expect(screen.queryByText('Availability saved.')).toBeNull();
 await fireEvent.press(screen.getByRole('radio', {name: 'Unavailable'}));await waitFor(() => expect(screen.getByText("You're marked as unavailable.")).toBeTruthy());expect(screen.queryByRole('alert')).toBeNull();
 await fireEvent.press(screen.getByRole('radio', {name: 'Available'}));await waitFor(() => expect(screen.getByText("You're marked as available.")).toBeTruthy());expect(setFixtureAvailability).toHaveBeenCalledTimes(3);await tree.unmount();
});

test('a stale snapshot cannot replace an acknowledged response; newer server replies can', async () => {
 const before = fixtureData({availability: fixtureAvailability('unavailable')}), tree = await render(element(before));
 await fireEvent.press(screen.getByRole('radio', {name: 'Available'}));await screen.findByText("You're marked as available.");
 await tree.rerender(element({...before}));expect(screen.getByRole('radio', {name: 'Available'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true}));
 await tree.rerender(element({...before, availability: fixtureAvailability('available', '2029-01-01T02:00:00Z')}));
 expect(screen.getByRole('radio', {name: 'Available'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true}));
 await tree.rerender(element({...before, availability: fixtureAvailability('unavailable', '2029-01-01T03:00:00Z')}));
 expect(screen.getByRole('radio', {name: 'Unavailable'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true}));await tree.unmount();
});

test('new request rounds do not inherit an old response or acknowledged selection', async () => {
 const f = fixtureData({availability: fixtureAvailability('unavailable')}), tree = await render(element(f));
 await fireEvent.press(screen.getByRole('radio', {name: 'Available'}));await screen.findByText("You're marked as available.");
 await tree.rerender(element({...f, invitation: {...f.invitation!, request_round: 2}}));
 expect(screen.getByText('Can you play in this fixture?')).toBeTruthy();expect(screen.getByRole('radio', {name: 'Available'})).toHaveProp('accessibilityState', expect.objectContaining({checked: false}));
 await fireEvent.press(screen.getByRole('radio', {name: 'Unavailable'}));await screen.findByText("You're marked as unavailable.");expect(setFixtureAvailability).toHaveBeenLastCalledWith('fixture', 'unavailable', 2);await tree.unmount();
});

test('reopening uses the persisted response without replaying a write', async () => {
 const f = fixtureData({availability: fixtureAvailability('unavailable')});const first = await render(element(f));await first.unmount();
 const second = await render(element(f));expect(screen.getByText("You're marked as unavailable.")).toBeTruthy();expect(setFixtureAvailability).not.toHaveBeenCalled();await second.unmount();
});

it.each([
 {status: 'cancelled'}, {workflow_stage: 'draft'}, {starts_at: '2020-01-01T19:30:00Z'},
 {invitation: null}, {selection: fixtureAssignment({confirmation_requested_at: '2029-01-01T01:00:00Z'})},
 {invitation: {...fixtureData().invitation!, selection_status: 'not_selected'}},
] as Partial<LeagueFixture>[])('preserves reply restrictions for %j', async patch => {
 const tree = await render(element(fixtureData({...patch, availability: fixtureAvailability('available')}), true));
 expect(screen.getByRole('radio', {name: 'Available'})).toBeDisabled();expect(screen.getByRole('radio', {name: 'Available'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true}));
 await fireEvent.press(screen.getByRole('radio', {name: 'Unavailable'}));expect(setFixtureAvailability).not.toHaveBeenCalled();await tree.unmount();
});

test('conditional availability retains the original commitment and is distinct from a board selection', async () => {
 const fixture = fixtureData({schedulingContext: {requestId: 'request', targetVersion: null, canSwitch: false, canExpressConditional: true, reason: null, conflicts: [{kind: 'fixture', id: 'original', club_id: 'other', name: 'Existing match', starts_at: '2030-07-01T18:30:00Z', ends_at: '2030-07-01T22:30:00Z', version: 'v1', can_view: true}]}});
 const tree = await render(element(fixture));expect(screen.queryByRole('radio', {name: 'Available'})).toBeNull();
 await fireEvent.press(screen.getByRole('radio', {name: 'I’d switch if selected'}));await screen.findByText("You'd switch if selected.");
 expect(screen.getByRole('radio', {name: 'I’d switch if selected'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true}));expect(setFixtureAvailability).toHaveBeenCalledWith('fixture', 'conditional', 1);expect(screen.queryByText(/Selected for the team/)).toBeNull();await tree.unmount();
});

test('an unmounted pending reply never refreshes or updates the departed screen', async () => {
 let finish!:(value: unknown) => void;jest.mocked(setFixtureAvailability).mockImplementationOnce(() => new Promise(resolve => {finish = resolve;}));
 const tree = await render(element(fixtureData()));await fireEvent.press(screen.getByRole('radio', {name: 'Available'}));await tree.unmount();await act(async () => finish(undefined));expect(changed).not.toHaveBeenCalled();expect(setFixtureAvailability).toHaveBeenCalledTimes(1);
});

test('the same confirmed choice is a no-op and availability updates never create a selection', async () => {
 const tree = await render(element(fixtureData({availability: fixtureAvailability('available')})));
 await fireEvent.press(screen.getByRole('radio', {name: 'Available'}));expect(setFixtureAvailability).not.toHaveBeenCalled();expect(screen.queryByText('Selected for the team.')).toBeNull();await tree.unmount();
});

test('a saved Available response remains checked when a new conflict requires conditional interest', async () => {
 const fixture = fixtureData({availability: fixtureAvailability('available'), schedulingContext: {requestId: 'request', targetVersion: null, canSwitch: false, canExpressConditional: true, reason: null, conflicts: [{kind: 'event', id: 'event', club_id: null, name: 'Original commitment', starts_at: '2030-07-01T18:30:00Z', ends_at: '2030-07-01T22:30:00Z', version: 'v1', can_view: true}]}});
 const tree = await render(element(fixture));expect(screen.getByRole('radio', {name: 'Available'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true, disabled: true}));expect(screen.queryByText('Original commitment')).toBeNull();
 await fireEvent.press(screen.getByRole('button', {name: 'Review existing plans'}));expect(screen.getByText('Original commitment')).toBeTruthy();expect(screen.getByRole('button', {name: 'View existing plans'})).toBeTruthy();
 await fireEvent.press(screen.getByRole('radio', {name: 'I’d switch if selected'}));await screen.findByText("You'd switch if selected.");expect(screen.getByRole('radio', {name: 'I’d switch if selected'})).toHaveProp('accessibilityState', expect.objectContaining({checked: true}));await tree.unmount();
});

test('a fresh fixture revision can clear a removed response while the old snapshot cannot', async () => {
 const f = fixtureData(), tree = await render(element(f));await fireEvent.press(screen.getByRole('radio', {name: 'Available'}));await screen.findByText("You're marked as available.");
 await tree.rerender(element({...f, updated_at: '2029-01-01T05:00:00Z'}));expect(screen.getByText('Can you play in this fixture?')).toBeTruthy();expect(screen.getByRole('radio', {name: 'Available'})).toHaveProp('accessibilityState', expect.objectContaining({checked: false}));await tree.unmount();
});
