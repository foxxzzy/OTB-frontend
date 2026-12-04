import { Children, isValidElement, type ReactNode } from 'react';
import { useProfile } from '@/features/profile/useProfile';
import { MembershipNotice } from '@/features/ecf/components/MembershipNotice';
import { ProfileHeader } from './ProfileHeader';

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: jest.fn() }) }));
jest.mock('@/features/profile/useProfile', () => ({ useDisplayName: () => 'Alex', useLoadedProfile: () => ({ username: 'alex' }), useProfile: jest.fn() }));
jest.mock('@/styles', () => ({ ...jest.requireActual('@/styles'), useTheme: () => ({ colors: {} }) }));
function texts(node: ReactNode): string {
  return Children.toArray(node).map(child => typeof child === 'string' ? child : isValidElement<{ children?: ReactNode }>(child) ? texts(child.props.children) : '').join(' ');
}

test('the ECF membership status is below the identity and the club is below the status', () => {
  jest.mocked(useProfile).mockReturnValue({ ecfState: { status: 'ready', summary: { identity: {
    ecfCode: '383735L', membershipDueDate: '2027-08-31', membershipCategory: 'GOLD', primaryClub: { name: 'Kingston', code: '7088' },
  } } } } as never);
  const children = Children.toArray(ProfileHeader().props.children);
  expect(texts(children[0])).toContain('383735L');
  expect(texts(children[0])).not.toContain('Kingston');
  expect(isValidElement(children[1]) && children[1].type === MembershipNotice).toBe(true);
  expect(texts(children[2])).toContain('Kingston');
});
