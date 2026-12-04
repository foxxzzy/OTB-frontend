// The opponent picked for a game: either a player row (someone who isn't an
// app user, entered by hand) or an app user found by username. Games against
// app users store their username in `games.username`; `games.opponent_id`
// still points at a player row for them (reused from earlier games against
// that user, or created when first needed), so head-to-head records work
// the same for both.

import { formatUsername } from '@/features/profile/usernames';

export type OpponentChoice =
  | { kind: 'player'; playerId: string; name: string }
  | {
      kind: 'user';
      username: string;
      displayName: string;
      /** The player row already used for this user in your games, if any. */
      playerId: string | null;
    };

export function opponentChoiceName(choice: OpponentChoice): string {
  return choice.kind === 'user' ? choice.displayName : choice.name;
}

/** "@gfod" for app users; null for everyone else. */
export function opponentChoiceHandle(choice: OpponentChoice): string | null {
  return choice.kind === 'user' ? formatUsername(choice.username) : null;
}

export function isSameOpponent(a: OpponentChoice | null, b: OpponentChoice): boolean {
  if (!a || a.kind !== b.kind) return false;
  return a.kind === 'user' ? a.username === (b as Extract<OpponentChoice, { kind: 'user' }>).username : a.playerId === b.playerId;
}
