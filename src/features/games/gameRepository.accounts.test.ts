import { getMyGame, listMyGamesAgainst } from './gameRepository';
import { linkManualOpponent, listMyOpponentChoices } from '@/features/players/playerRepository';

const mockFilters: Array<[string, ...unknown[]]> = [];
const mockRpc = jest.fn();
const mockRow = {
  id: 'saved-game', opponent: { id: 'manual-id', name: 'Old spelling', ecf_code: null, fide_id: null, created_by: 'owner' },
  opponent_user: null, username: 'eoin', colour: 'white', result: '1-0', played_on: '2026-10-04', moves: ['e4', 'e5'],
  shared_club_ids: [], ecf_result_id: 'official', scan: null,
};
jest.mock('@/lib/supabase/currentUserId', () => ({ getCurrentUserId: async () => 'owner' }));
jest.mock('@/lib/supabase/client', () => ({ supabase: {
  rpc: (...args: unknown[]) => mockRpc(...args),
  from: (table: string) => {
    let columns = '';
    const query = {
      select: (value: string) => { columns = value; return query; },
      eq: (...args: unknown[]) => { mockFilters.push(['eq', ...args]); return query; },
      not: (...args: unknown[]) => { mockFilters.push(['not', ...args]); return query; },
      or: (...args: unknown[]) => { mockFilters.push(['or', ...args]); return query; },
      order: () => query, limit: () => query,
      maybeSingle: async () => ({ data: columns === 'username' ? { username: 'eoin' } : mockRow, error: null }),
      range: async () => ({ data: [mockRow], error: null }),
      then: (resolve: (value: unknown) => unknown) => resolve({ data: table === 'players' ? [mockRow.opponent] : [mockRow], error: null }),
    };
    return query;
  },
} }));
beforeEach(() => {
  mockFilters.length = 0; mockRpc.mockReset();
  mockRpc.mockResolvedValue({ data: [{ username: 'eoin', display_name: 'Eoin Fox' }], error: null });
});

test('an account-linked game displays the current directory name without replacing its IDs or moves', async () => {
  const game = await getMyGame('saved-game');
  expect(game).toMatchObject({ id: 'saved-game', ecfResultId: 'official', moves: ['e4', 'e5'],
    opponent: { id: 'manual-id', name: 'Eoin Fox' }, opponentUsername: 'eoin' });
  expect(mockFilters).toContainEqual(['eq', 'owner_id', 'owner']);
  expect(mockRpc).toHaveBeenCalledWith('get_own_opponent_accounts');
});
test('head-to-head loads the owner’s games under the saved player ID or the same linked account', async () => {
  await listMyGamesAgainst('manual-id');
  expect(mockFilters).toContainEqual(['or', 'opponent_id.eq."manual-id",username.eq."eoin"']);
  expect(mockFilters.filter(f => f[0] === 'eq' && f[1] === 'owner_id')).toEqual([
    ['eq', 'owner_id', 'owner'], ['eq', 'owner_id', 'owner'],
  ]);
});
test('the opponent picker lists the linked account once and removes its manual duplicate', async () => {
  expect(await listMyOpponentChoices()).toEqual([{ kind: 'user', username: 'eoin', displayName: 'Eoin Fox', playerId: 'manual-id' }]);
});
test('bulk linking sends only opponent/account identifiers and lets the database derive the owner', async () => {
  mockRpc.mockResolvedValue({ data: 2, error: null });
  expect(await linkManualOpponent('manual-id', 'eoin')).toBe(2);
  expect(mockRpc).toHaveBeenCalledWith('link_manual_opponent', { p_player: 'manual-id', p_username: 'eoin' });
});
