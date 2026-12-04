import { Children, isValidElement, type ReactNode } from 'react';
import { createClub, updateClubDetails } from '@/features/club/clubRepository';
import { ClubCreation, ClubEdit, ClubExitConfirmation } from './ClubDialogs';

jest.mock('@/features/club/clubRepository', () => ({ createClub: jest.fn(), updateClubDetails: jest.fn() }));
let mockStates: Record<number, unknown> = {};
let mockIndex = 0;
jest.mock('react', () => ({ ...jest.requireActual('react'),useEffect:jest.fn(),
  useState: (initial: unknown) => {
    const index = mockIndex++;
    return [Object.hasOwn(mockStates, index) ? mockStates[index] : initial, jest.fn()];
  },
  useRef: (initial: unknown) => ({ current: initial }),
}));

type Props = { children?: ReactNode; label?: string; disabled?: boolean; onPress?: () => Promise<void> };
function propsIn(node: ReactNode): Props[] {
  return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...propsIn(child.props.children)] : []);
}
const club = { id: 'club', name: 'My Club', description: '', ecf_code: null, created_at: '', role: 'owner', status: 'approved', memberCount: 1 } as const;
beforeEach(() => { mockStates = {}; mockIndex = 0; jest.clearAllMocks(); });

test('creation requires organiser acknowledgement, and duplicate submissions share one request', async () => {
  mockStates = { 0: 'My Club' };
  const onCreated = jest.fn();
  let props = propsIn(ClubCreation({ onCreated, onClose: jest.fn() }));
  expect(props.find(item => item.label === 'Create club')?.disabled).toBe(false);
  await props.find(item => item.label === 'Create club')!.onPress!();
  expect(createClub).not.toHaveBeenCalled();
  mockStates[3] = true; mockIndex = 0;
  props = propsIn(ClubCreation({ onCreated, onClose: jest.fn() }));
  const button = props.find(item => item.label === 'Create club')!;
  expect(button.disabled).toBe(false);
  jest.mocked(createClub).mockResolvedValue('new-club');
  await Promise.all([button.onPress!(), button.onPress!()]);
  expect(createClub).toHaveBeenCalledTimes(1);
  expect(onCreated).toHaveBeenCalledWith('new-club');
});

test('deletion stays disabled until the exact club name is typed', async () => {
  const onConfirm = jest.fn().mockResolvedValue(undefined);
  let props = propsIn(ClubExitConfirmation({ club, deleting: true, onConfirm, onClose: jest.fn() }));
  expect(props.find(item => item.label === 'Permanently delete club')?.disabled).toBe(true);
  mockStates[0] = 'my club'; mockIndex = 0;
  props = propsIn(ClubExitConfirmation({ club, deleting: true, onConfirm, onClose: jest.fn() }));
  expect(props.find(item => item.label === 'Permanently delete club')?.disabled).toBe(true);
  mockStates[0] = club.name; mockIndex = 0;
  props = propsIn(ClubExitConfirmation({ club, deleting: true, onConfirm, onClose: jest.fn() }));
  const button = props.find(item => item.label === 'Permanently delete club')!;
  expect(button.disabled).toBe(false);
  await button.onPress!();
  expect(onConfirm).toHaveBeenCalledWith(club.name);
});

test('leaving has its own confirmation without requiring a club deletion', async () => {
  const onConfirm = jest.fn().mockResolvedValue(undefined);
  const props = propsIn(ClubExitConfirmation({ club: { ...club, role: 'member' }, deleting: false, onConfirm, onClose: jest.fn() }));
  expect(props.some(item => item.label === 'Permanently delete club')).toBe(false);
  await props.find(item => item.label === 'Leave club')!.onPress!();
  expect(onConfirm).toHaveBeenCalledWith('');
});

test('club editing saves the selected club’s name, description and ECF code once', async () => {
  mockStates = { 0: 'New name', 1: 'New description', 2: 'abcd' };
  const onSaved = jest.fn();
  const props = propsIn(ClubEdit({ club, onSaved, onClose: jest.fn() }));
  const save = props.find(item => item.label === 'Save club details')!;
  await Promise.all([save.onPress!(), save.onPress!()]);
  expect(updateClubDetails).toHaveBeenCalledTimes(1);
  expect(updateClubDetails).toHaveBeenCalledWith(club.id, 'New name', 'New description', 'ABCD');
  expect(onSaved).toHaveBeenCalledTimes(1);
});
