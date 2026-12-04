import { Children, isValidElement, type ReactNode } from 'react';
import { FixtureDeleteAction } from './FixtureDeleteAction';
import { deleteFixture } from '@/features/club/fixtureRepository';
import type { LeagueFixture } from '@/features/club/fixtureTypes';
let mockConfirming = false;
let mockIndex = 0;
jest.mock('react', () => ({ ...jest.requireActual('react'), useState: (initial: unknown) => [mockIndex++ === 0 ? mockConfirming : initial, jest.fn()], useRef: (initial: unknown) => ({ current: initial }) }));
jest.mock('@/features/club/fixtureRepository', () => ({ deleteFixture: jest.fn() }));
type Props = { children?: ReactNode; label?: string; onPress?: () => Promise<void> };
function props(node: ReactNode): Props[] { return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...props(child.props.children)] : []); }
const fixture = { id: 'fixture', club_id: 'club', canManage: true, updated_at: '2030-01-01T12:00:00Z' } as LeagueFixture;
function render(onDeleted = jest.fn()) { mockIndex = 0; return props(FixtureDeleteAction({ fixture, onDeleted })); }
beforeEach(() => { mockConfirming = false; jest.clearAllMocks(); });
test('deletion requires explicit confirmation and sends the concurrency token once', async () => {
  expect(render().some(p => p.label === 'Delete fixture')).toBe(true);
  expect(render().some(p => p.label === 'Delete fixture permanently')).toBe(false);
  expect(deleteFixture).not.toHaveBeenCalled();
  mockConfirming = true;
  const onDeleted = jest.fn();
  jest.mocked(deleteFixture).mockResolvedValue(undefined);
  const remove = render(onDeleted).find(p => p.label === 'Delete fixture permanently')!.onPress!;
  await Promise.all([remove(), remove()]);
  expect(deleteFixture).toHaveBeenCalledTimes(1);
  expect(deleteFixture).toHaveBeenCalledWith(fixture);
  expect(onDeleted).toHaveBeenCalledTimes(1);
});
test('a failed delete keeps the user on the fixture; unprivileged fixtures hide the action', async () => {
  mockConfirming = true;
  const onDeleted = jest.fn();
  jest.mocked(deleteFixture).mockRejectedValue(new Error('Permission denied'));
  await render(onDeleted).find(p => p.label === 'Delete fixture permanently')!.onPress!();
  expect(onDeleted).not.toHaveBeenCalled();
  mockIndex = 0;
  expect(FixtureDeleteAction({ fixture: { ...fixture, canManage: false }, onDeleted })).toBeNull();
});
