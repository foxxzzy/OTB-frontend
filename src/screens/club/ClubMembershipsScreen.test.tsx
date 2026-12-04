import { Children, isValidElement, type ReactNode } from 'react';
import type { RootScreenProps } from '@/app/navigation/routes';
import { useFocusedData } from '@/hooks/useFocusedData';
import { useWorkspace } from '@/features/club/WorkspaceProvider';
import { getExpiringClubMemberships } from '@/features/club/clubRepository';
import { ClubMembershipsScreen } from './ClubMembershipsScreen';

jest.mock('react', () => ({ ...jest.requireActual('react'), useEffect:jest.fn(), useCallback: (callback: unknown) => callback }));
jest.mock('@/hooks/useFocusedData', () => ({ useFocusedData: jest.fn() }));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:jest.fn()})}));
jest.mock('@/features/club/WorkspaceProvider', () => ({ useWorkspace: jest.fn() }));
jest.mock('@/features/club/clubRepository', () => ({ getExpiringClubMemberships: jest.fn() }));
type Props = { children?: ReactNode };
function texts(node: ReactNode): string {
  return Children.toArray(node).map(child => typeof child === 'string' ? child : isValidElement<Props>(child) ? texts(child.props.children) : '').join(' ');
}
const route = { params: { clubId: 'club',window:'urgent' } } as RootScreenProps<'ClubMemberships'>['route'];

test('the expiry page separates approaching and already expired memberships with names and ECF codes', () => {
  jest.mocked(useWorkspace).mockReturnValue({ mode: 'club' } as never);
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'ready', data: { asOf: '2026-10-30', beforeDate: '2026-11-30', unknownCount: 1, members: [
    { id: 'one', name: 'Alice', ecfCode: '383735L', membership: { dueDate: '2026-11-20', category: 'GOLD', checkedAt: null } },
    { id: 'two', name: 'Bob', ecfCode: '120787J', membership: { dueDate: '2026-10-01', category: 'BRONZE', checkedAt: null } },
  ] } }, reload: jest.fn() } as never);
  const text = texts(ClubMembershipsScreen({ route } as RootScreenProps<'ClubMemberships'>));
  expect(text).toContain('Expiring in the next 6 weeks');
  expect(text).toContain('Already expired');
  expect(text).toContain('Alice');
  expect(text).toContain('ECF 383735L');
  expect(text).toContain('Bob');
  expect(text).toContain('no available ECF expiry date');
});

test('personal mode does not request the management-only expiry endpoint', async () => {
  jest.mocked(useWorkspace).mockReturnValue({ mode: 'user' } as never);
  jest.mocked(useFocusedData).mockReturnValue({ state: { status: 'loading' }, reload: jest.fn() } as never);
  jest.mocked(useFocusedData).mockClear();
  expect(texts(ClubMembershipsScreen({ route } as RootScreenProps<'ClubMemberships'>))).toContain('Expiring ECF');
  await jest.mocked(useFocusedData).mock.calls[0][0]();
  expect(getExpiringClubMemberships).not.toHaveBeenCalled();
});
