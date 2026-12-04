import { Children, isValidElement, type ReactNode } from 'react';
import * as Linking from 'expo-linking';
import { MembershipNotice, EventMembershipWarning } from './MembershipNotice';

jest.mock('expo-linking', () => ({ openURL: jest.fn() }));
jest.mock('@/components/ui/toast/ToastProvider', () => ({ useToast: () => jest.fn() }));
jest.mock('@/styles', () => ({ ...jest.requireActual('@/styles'), useTheme: () => ({ colors: { win: 'green', warning: 'yellow', loss: 'red', muted: 'grey',textMuted:'readable-grey',lossText:'readable-red',warningText:'readable-yellow' } }) }));
type Props = { children?: ReactNode; label?: string; color?: string; onPress?: () => Promise<void> };
function propsIn(node: ReactNode): Props[] {
  return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...propsIn(child.props.children)] : []);
}
const render = (dueDate: string | null) => MembershipNotice({ membership: { dueDate, category: 'GOLD', checkedAt: null }, allowRenew: true, today: '2026-10-30' });

test('profile status uses green, yellow and red and only offers renewal when red', async () => {
  let props = propsIn(render('2027-02-01'));
  expect(props.some(item => item.color === 'green' && item.children === 'Expires 1 Feb 2027')).toBe(true);
  expect(props.some(item => item.label === 'Renew')).toBe(false);
  props = propsIn(render('2026-12-15'));
  expect(props.some(item => item.color === 'readable-yellow' && item.children === 'Expires 15 Dec 2026')).toBe(true);
  expect(props.some(item => item.label === 'Renew')).toBe(false);
  props = propsIn(render('2026-11-01'));
  expect(props.some(item => item.color === 'readable-red' && item.children === 'Expires 1 Nov 2026')).toBe(true);
  await props.find(item => item.label === 'Renew')!.onPress!();
  expect(Linking.openURL).toHaveBeenCalledWith('https://ecf.justgo.com/');
  expect(propsIn(render('2026-10-01')).some(item => item.children === 'Expired 1 Oct 2026')).toBe(true);
});

test('unknown expiry stays neutral and future-event expiry is an explicit warning', () => {
  const unknown = propsIn(render(null));
  expect(unknown.some(item => item.color === 'readable-grey' && item.children === 'Expiry date unavailable')).toBe(true);
  expect(unknown.some(item => item.label === 'Renew')).toBe(false);
  const warning = propsIn(EventMembershipWarning({ warning: 'expires_before_event', dueDate: '2026-11-30' }));
  expect(warning.some(item => item.color === 'readable-red' && item.children?.toString().includes('before this event'))).toBe(true);
  expect(EventMembershipWarning({ warning: null, dueDate: '2027-08-31' })).toBeNull();
});
