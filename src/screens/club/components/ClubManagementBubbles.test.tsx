import { Children, isValidElement } from 'react';
import { ClubManagementBubbles } from './ClubManagementBubbles';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate }) }));
jest.mock('@/styles', () => ({ ...jest.requireActual('@/styles'), useTheme: () => ({ colors: {} }) }));

test('four management bubbles open their existing sections and the expiry review', () => {
  const screen = ClubManagementBubbles({ clubId: 'club', memberCount: 12, expiringCount: 3 });
  const children = Children.toArray(screen.props.children);
  const buttons = children.filter(child => isValidElement(child));
  expect(buttons).toHaveLength(4);
  buttons.forEach(child => { if (isValidElement<{ onPress: () => void }>(child)) child.props.onPress(); });
  expect(mockNavigate.mock.calls).toEqual([
    ['ClubGames', { clubId: 'club' }], ['Members', { clubId: 'club' }], ['ClubMemberships', { clubId: 'club' }], ['ClubEvents', { clubId: 'club', create: true }],
  ]);
});
