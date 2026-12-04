import type { OpponentChoice } from './opponentChoice';
import { buildOpponentSuggestions, isListedName } from './opponentSuggestions';

const known: OpponentChoice[] = [
  { kind: 'user', username: 'gfod', displayName: 'George Fodor', playerId: 'p-gfod' },
  { kind: 'player', playerId: 'p1', name: 'Alice Smith' },
  { kind: 'player', playerId: 'p2', name: 'Bob Jones' },
];

describe('buildOpponentSuggestions', () => {
  it('lists everyone known when there is no query', () => {
    const result = buildOpponentSuggestions(known, [], '');
    expect(result.users.map((u) => u.username)).toEqual(['gfod']);
    expect(result.players.map((p) => p.name)).toEqual(['Alice Smith', 'Bob Jones']);
  });

  it('finds users by username (with or without @) and by display name', () => {
    expect(buildOpponentSuggestions(known, [], '@gfo').users).toHaveLength(1);
    expect(buildOpponentSuggestions(known, [], 'fodor').users).toHaveLength(1);
    expect(buildOpponentSuggestions(known, [], 'alice').users).toHaveLength(0);
  });

  it('merges search results, keeping the known player row and ranking username prefixes first', () => {
    const found = [
      { username: 'gfod', displayName: 'George Fodor' },
      { username: 'zed', displayName: 'Gfod Fan' },
      { username: 'gfodder', displayName: 'Greta Fodder' },
    ];
    const { users } = buildOpponentSuggestions(known, found, 'gfod');
    expect(users.map((u) => u.username)).toEqual(['gfod', 'gfodder', 'zed']);
    expect(users[0].playerId).toBe('p-gfod');
    expect(users[1].playerId).toBeNull();
  });

  it('ignores stale search results once the query is cleared', () => {
    const { users } = buildOpponentSuggestions(known, [{ username: 'zed', displayName: 'Zed' }], ' ');
    expect(users.map((u) => u.username)).toEqual(['gfod']);
  });
});

describe('isListedName', () => {
  it('matches an existing name case-insensitively', () => {
    const suggestions = buildOpponentSuggestions(known, [], 'alice smith');
    expect(isListedName(suggestions, 'ALICE SMITH ')).toBe(true);
    expect(isListedName(suggestions, 'Alice')).toBe(false);
    expect(isListedName(buildOpponentSuggestions(known, [], 'gfod'), 'GFOD')).toBe(true);
  });
});
