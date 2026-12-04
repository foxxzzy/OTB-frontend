jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
import { Children, isValidElement, type ReactNode } from 'react';
import { LinkPlayerAccountSheet } from './LinkPlayerAccountSheet';
import { linkManualOpponent } from '@/features/players/playerRepository';
import type { OpponentChoice } from '@/features/players/opponentChoice';
import type { Player } from '@/features/players/playerTypes';

let mockStates: unknown[] = [];
let mockIndex = 0;
jest.mock('react', () => ({ ...jest.requireActual('react'), useEffect: jest.fn(),
  useState: (initial: unknown) => {
    const index = mockIndex++;
    if (!(index in mockStates)) mockStates[index] = initial;
    return [mockStates[index], (value: unknown) => { mockStates[index] = value; }];
  },
}));
jest.mock('@/features/players/playerRepository', () => ({ linkManualOpponent: jest.fn() }));
jest.mock('@/features/games/form/OpponentPickerSheet', () => ({ OpponentPickerSheet: 'OpponentPickerSheet' }));

const player = { id: 'saved-opponent', name: 'Old spelling', createdBy: 'owner', ecfCode: null, fideId: null } as Player;
const account = { kind: 'user', username: 'eoin', displayName: 'Eoin Fox', playerId: null } as const;
type Props = { children?: ReactNode; label?: string; onPress?: () => Promise<void> | void };
function props(node: ReactNode): Props[] {
  return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...props(child.props.children)] : []);
}
const onClose = jest.fn(); const onLinked = jest.fn();
function render() {
  mockIndex = 0;
  return LinkPlayerAccountSheet({ visible: true, player, gameCount: 2, onClose, onLinked });
}
beforeEach(() => { mockStates = []; jest.clearAllMocks(); });

test('account selection only prepares a confirmation; it does not change any saved games yet', () => {
  const picker = render();
  expect(picker.props.mode).toBe('accounts');
  picker.props.onSelect(account);
  expect(linkManualOpponent).not.toHaveBeenCalled();
  const confirmation = render();
  expect(props(confirmation.props.confirmation).some(p => p.label === 'Link to this account')).toBe(true);
  expect(confirmation.props.visible).toBe(true); // one modal throughout search/review
});
test('explicit confirmation links the saved opponent and refreshes only after success', async () => {
  render().props.onSelect(account);
  jest.mocked(linkManualOpponent).mockResolvedValue(2);
  await props(render().props.confirmation).find(p => p.label === 'Link to this account')!.onPress!();
  expect(linkManualOpponent).toHaveBeenCalledWith('saved-opponent', 'eoin');
  expect(onLinked).toHaveBeenCalledTimes(1);
});
test('a failed link leaves the choice available and does not report success', async () => {
  render().props.onSelect(account);
  jest.mocked(linkManualOpponent).mockRejectedValue(new Error('offline'));
  await props(render().props.confirmation).find(p => p.label === 'Link to this account')!.onPress!();
  expect(onLinked).not.toHaveBeenCalled();
  expect(props(render().props.confirmation).some(p => p.children === 'We couldn’t link this opponent.')).toBe(true);
});
test('a manual-player selection cannot be used as an account link', () => {
  render().props.onSelect({ kind: 'player', playerId: 'manual', name: 'Someone' } satisfies OpponentChoice);
  expect(render().props.confirmation).toBeUndefined();
});
