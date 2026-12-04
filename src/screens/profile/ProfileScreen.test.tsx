jest.mock('@/features/ecf/archiveRepository',()=>({getEcfResults:jest.fn()}));
import { useEcf } from '@/features/ecf/useEcf';
import { ProfileScreen } from './ProfileScreen';

jest.mock('@/features/ecf/useEcf', () => ({ useEcf: jest.fn() }));
jest.mock('./components/ProfileHeader', () => ({ ProfileHeader: () => null }));
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: (initial: unknown) => [initial, jest.fn()],
  useRef: (initial: unknown) => ({ current: initial }),
}));

test('profile uses pull-to-refresh and coalesces repeated pulls while its request is pending', async () => {
  let finish!: () => void;
  const reload = jest.fn(() => new Promise<void>(resolve => { finish = resolve; }));
  jest.mocked(useEcf).mockReturnValue({ state: { status: 'unlinked' }, reload });
  const screen = ProfileScreen();
  expect(screen.props.refreshing).toBe(false);
  const first = screen.props.onRefresh();
  await screen.props.onRefresh();
  expect(reload).toHaveBeenCalledTimes(1);
  finish();
  await first;
  const second = screen.props.onRefresh();
  expect(reload).toHaveBeenCalledTimes(2);
  finish();
  await second;
});
