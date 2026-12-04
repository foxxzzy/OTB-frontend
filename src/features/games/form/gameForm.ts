// Values edited on the game details form, and their conversion to a GameInput.
// Kept free of React so the rules are easy to test.

import { getGameOutcome, toGameResult } from '@/features/games/gameOutcome';
import type { Game, GameInput, GameOutcome, PieceColour } from '@/features/games/gameTypes';
import { normaliseEco } from '@/features/openings/openingLookup';
import type { OpponentChoice } from '@/features/players/opponentChoice';
import type { RatingSystem } from '@/features/players/playerTypes';
import { isValidIsoDate } from '@/utils/formatDate';

export interface GameFormValues {
  opponent: OpponentChoice | null;
  colour: PieceColour;
  outcome: GameOutcome;
  playedOn: string;
  eventName: string;
  round: string;
  timeControl: string;
  ratingSystem: RatingSystem | 'none';
  playerRating: string;
  opponentRating: string;
  eco: string;
}

// Ratings are stored as smallint; anything outside this range is a typo.
const MAX_RATING = 3500;

export function emptyGameForm(today: string): GameFormValues {
  return {
    opponent: null,
    colour: 'white',
    outcome: 'win',
    playedOn: today,
    eventName: '',
    round: '',
    timeControl: '',
    ratingSystem: 'none',
    playerRating: '',
    opponentRating: '',
    eco: '',
  };
}

export function gameToForm(game: Game): GameFormValues {
  return {
    opponent: game.opponentUsername
      ? { kind: 'user', username: game.opponentUsername, displayName: game.opponent.name, playerId: game.opponent.id }
      : { kind: 'player', playerId: game.opponent.id, name: game.opponent.name },
    colour: game.colour,
    outcome: getGameOutcome(game),
    playedOn: game.playedOn,
    eventName: game.eventName ?? '',
    round: game.round ?? '',
    timeControl: game.timeControl ?? '',
    ratingSystem: game.ratingSystem ?? 'none',
    playerRating: game.playerRating?.toString() ?? '',
    opponentRating: game.opponentRating?.toString() ?? '',
    eco: game.eco ?? '',
  };
}

type ParsedRating = { ok: true; value: number | null } | { ok: false };

function parseRating(text: string): ParsedRating {
  const trimmed = text.trim();
  if (!trimmed) return { ok: true, value: null };
  if (!/^\d+$/.test(trimmed)) return { ok: false };
  const value = Number(trimmed);
  return value > 0 && value <= MAX_RATING ? { ok: true, value } : { ok: false };
}

const optionalText = (text: string) => text.trim() || null;

export type GameFormResult = { ok: true; input: GameInput } | { ok: false; message: string };

export function gameFormErrors(values:GameFormValues,today:string,{includeEco=true}={}):Partial<Record<keyof GameFormValues,string>> {
  const errors:Partial<Record<keyof GameFormValues,string>>={};
  if(!values.opponent)errors.opponent='Choose your opponent.';
  if(!isValidIsoDate(values.playedOn))errors.playedOn='Choose a valid game date.';
  else if(values.playedOn>today)errors.playedOn='The date can’t be in the future.';
  if(!parseRating(values.playerRating).ok)errors.playerRating=`Ratings must be whole numbers up to ${MAX_RATING}.`;
  if(!parseRating(values.opponentRating).ok)errors.opponentRating=`Ratings must be whole numbers up to ${MAX_RATING}.`;
  if(includeEco && values.eco.trim() && !normaliseEco(values.eco))errors.eco='ECO codes look like B90: a letter A–E and two digits.';
  return errors;
}

/**
 * Validates the form. `includeEco` is false when the opening will come from
 * the game's moves, so a hand-entered code never overrides it.
 */
export function toGameInput(values: GameFormValues, today: string, { includeEco = true } = {}): GameFormResult {
  const message=Object.values(gameFormErrors(values,today,{includeEco})).find(Boolean);
  if(message)return {ok:false,message};

  const playerRating = parseRating(values.playerRating);
  const opponentRating = parseRating(values.opponentRating);
  if (!playerRating.ok || !opponentRating.ok) return { ok: false, message: `Ratings must be whole numbers up to ${MAX_RATING}.` };

  const eco = includeEco && values.eco.trim() ? normaliseEco(values.eco) : null;
  if (includeEco && values.eco.trim() && !eco) return { ok: false, message: 'ECO codes look like B90: a letter A–E and two digits.' };

  return {
    ok: true,
    input: {
      opponent: values.opponent!,
      colour: values.colour,
      result: toGameResult(values.outcome, values.colour),
      playedOn: values.playedOn,
      eventName: optionalText(values.eventName),
      round: optionalText(values.round),
      timeControl: optionalText(values.timeControl),
      ratingSystem: values.ratingSystem === 'none' ? null : values.ratingSystem,
      playerRating: playerRating.value,
      opponentRating: opponentRating.value,
      ...(includeEco && { eco }),
    },
  };
}
