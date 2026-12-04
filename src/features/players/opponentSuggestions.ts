// The opponent picker's list: app users first (matched by username or
// display name), then people who aren't app users. Kept free of React so
// the ordering is easy to test.

import type { PublicUser } from '@/features/profile/profileTypes';

import type { OpponentChoice } from './opponentChoice';

type UserChoice = Extract<OpponentChoice, { kind: 'user' }>;
type PlayerChoice = Extract<OpponentChoice, { kind: 'player' }>;

export interface OpponentSuggestions {
  users: UserChoice[];
  players: PlayerChoice[];
}

const toNeedle = (query: string) => query.trim().replace(/^@+/, '').toLowerCase();

function userRank(user: UserChoice, needle: string): number {
  if (!needle) return 0;
  if (user.username.startsWith(needle)) return 0;
  if (user.displayName.toLowerCase().startsWith(needle)) return 1;
  return 2;
}

/**
 * `known` are the user's previous opponents (listMyOpponentChoices); `found`
 * are app users from a search for `query`. Users are deduplicated by
 * username, keeping the known entry so its player row is reused.
 */
export function buildOpponentSuggestions(known: OpponentChoice[], found: PublicUser[], query: string): OpponentSuggestions {
  const needle = toNeedle(query);
  const matches = (...texts: string[]) => !needle || texts.some((text) => text.toLowerCase().includes(needle));

  const users = new Map<string, UserChoice>();
  for (const choice of known) {
    if (choice.kind === 'user' && matches(choice.username, choice.displayName)) users.set(choice.username, choice);
  }
  if (needle) {
    for (const user of found) {
      if (!users.has(user.username)) users.set(user.username, { kind: 'user', ...user, playerId: null });
    }
  }
  const players = known.filter((choice): choice is PlayerChoice => choice.kind === 'player' && matches(choice.name));

  return {
    users: [...users.values()].sort(
      (a, b) => userRank(a, needle) - userRank(b, needle) || a.displayName.localeCompare(b.displayName),
    ),
    players,
  };
}

/** True when `query` is exactly the name or username of someone already listed. */
export function isListedName(suggestions: OpponentSuggestions, query: string): boolean {
  const name = query.trim().toLowerCase();
  return (
    suggestions.players.some((player) => player.name.toLowerCase() === name) ||
    suggestions.users.some((user) => user.displayName.toLowerCase() === name || user.username === toNeedle(query))
  );
}
