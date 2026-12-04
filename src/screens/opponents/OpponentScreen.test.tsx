import { Children, isValidElement, type ReactNode } from 'react';
import { OpponentScreen } from './OpponentScreen';
import { useOpponentData } from './useOpponentData';
import type { RootScreenProps } from '@/app/navigation/routes';

jest.mock('react', () => ({ ...jest.requireActual('react'), useState: () => [false, jest.fn()] }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: jest.fn() }) }));
jest.mock('@/features/auth/useAuth', () => ({ useAuth: () => ({ state: { status: 'signedIn', user: { id: 'owner' } } }) }));
jest.mock('./useOpponentData', () => ({ useOpponentData: jest.fn() }));
jest.mock('./components/RenamePlayerSheet', () => ({ RenamePlayerSheet: 'RenamePlayerSheet' }));
jest.mock('./components/LinkPlayerAccountSheet', () => ({ LinkPlayerAccountSheet: 'LinkPlayerAccountSheet' }));
jest.mock('@/components/layout/Screen', () => ({ Screen: 'Screen' }));
jest.mock('@/components/layout/ScreenHeader', () => ({ ScreenHeader: 'ScreenHeader' }));
jest.mock('@/components/ui/toast/ToastProvider', () => ({ useToast: () => jest.fn() }));

type Props = { children?: ReactNode; label?: string };
function props(node: ReactNode): Props[] { return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...props(child.props.children)] : []); }
const player = { id: 'saved', name: 'Someone', createdBy: 'owner', ecfCode: null, fideId: null };
function actions(patch: object = {}, username: string | null = null) {
  jest.mocked(useOpponentData).mockReturnValue({ state: { status: 'ready', data: { player: { ...player, ...patch }, record: null,
    games: [{ id: 'game', opponentUsername: username, opponent: player, moves: [], eco: null, colour: 'white' }] } }, reload: jest.fn() } as never);
  return props(OpponentScreen({ route: { params: { playerId: 'saved' } } } as RootScreenProps<'Opponent'>)).map(p => p.label);
}
test('only our unlinked manual opponent exposes bulk account linking', () => {
  expect(actions()).toContain('Link to an OTB account');
  expect(actions({ createdBy: 'someone-else' })).not.toContain('Link to an OTB account');
  expect(actions({ ecfCode: '123456A' })).not.toContain('Link to an OTB account');
  expect(actions({}, 'existing')).not.toContain('Link to an OTB account');
});
