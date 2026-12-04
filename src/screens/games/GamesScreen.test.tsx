import { Children, isValidElement, type ReactNode } from 'react';
import { GamesScreen } from './GamesScreen';
import { useFocusedData } from '@/hooks/useFocusedData';
import { getEcfResults, refreshEcfResults } from '@/features/ecf/archiveRepository';
import { listMyGames } from '@/features/games/gameRepository';

const mockGamesReload = jest.fn(); const mockArchiveReload = jest.fn();
jest.mock('react', () => ({ ...jest.requireActual('react'), useEffect: jest.fn(), useMemo: (fn: () => unknown) => fn(), useCallback: (fn: unknown) => fn,
  useState: (initial: unknown) => [initial, jest.fn()] }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: jest.fn() }) }));
jest.mock('@/hooks/useFocusedData', () => ({ useFocusedData: jest.fn() }));
jest.mock('@/features/ecf/archiveRepository', () => ({ getEcfResults: jest.fn(), refreshEcfResults: jest.fn() }));
jest.mock('@/features/games/gameRepository', () => ({ listMyGames: jest.fn() }));
jest.mock('@/components/layout/Screen', () => ({ Screen: 'Screen' }));
jest.mock('@/components/ui/toast/ToastProvider', () => ({ useToast: () => jest.fn() }));
jest.mock('@/features/games/components/AddGameSheet', () => ({ AddGameSheet: 'AddGameSheet' }));
jest.mock('./components/GameFiltersSheet', () => ({ GameFiltersSheet: 'GameFiltersSheet' }));
jest.mock('./useGameFilters', () => ({ useGameFilters: () => ({ filters: jest.requireActual('@/features/games/filterGames').DEFAULT_GAME_FILTERS, updateFilters: jest.fn(), clearFilters: jest.fn(), activeSheetFilterCount: 0 }) }));
type Props = { children?: ReactNode; label?: string; ListHeaderComponent?: ReactNode; data?: unknown[]; onRefresh?: () => Promise<void> };
function props(node: ReactNode): Props[] { return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...props(child.props.children), ...props(child.props.ListHeaderComponent)] : []); }

test('Games removes count/status paragraphs and refreshes both saved games and ECF through pull-to-refresh', async () => {
  jest.mocked(useFocusedData).mockImplementation(load => load === getEcfResults
    ? { state: { status: 'ready', data: { linked: true, results: [], sync: [], refreshing: false } }, reload: mockArchiveReload } as never
    : { state: { status: 'ready', data: [] }, reload: mockGamesReload } as never);
  const nodes = props(GamesScreen());
  expect(nodes.some(p => p.label === 'Refresh ECF results')).toBe(false);
  expect(nodes.some(p => typeof p.children === 'string' && /available ECF results|with moves|Last updated|coverage may be/i.test(p.children))).toBe(false);
  await nodes.find(p => p.onRefresh)!.onRefresh!();
  expect(refreshEcfResults).toHaveBeenCalledTimes(1);
  expect(mockGamesReload).toHaveBeenCalledTimes(1);
  expect(mockArchiveReload).toHaveBeenCalledTimes(1);
  expect(useFocusedData).toHaveBeenCalledWith(listMyGames, expect.any(String));
});
