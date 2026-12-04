// Turns the user's stored games into PGN or CSV, on the device.
// Players are named from the owner's point of view: the owner's display name
// for their colour, the opponent's player name for the other.

import { getGameOpening } from '@/features/openings/openingLookup';

import { getGameOutcome, OUTCOME_LABELS } from './gameOutcome';
import type { Game } from './gameTypes';

export type ExportRange = 'all' | 'lastYear' | 'thisSeason';

/** Games in the range, oldest first. `today` is an ISO date (YYYY-MM-DD). */
export function selectGamesForExport(games: Game[], range: ExportRange, today: string): Game[] {
  const from = range === 'all' ? null : range === 'lastYear' ? oneYearBefore(today) : seasonStart(today);
  return games
    .filter((game) => from === null || game.playedOn >= from)
    .sort((a, b) => a.playedOn.localeCompare(b.playedOn) || a.id.localeCompare(b.id));
}

function oneYearBefore(today: string): string {
  const [year, month, day] = today.split('-');
  return `${Number(year) - 1}-${month}-${day}`;
}

/** English chess seasons run from 1 September to 31 August. */
export function seasonStart(today: string): string {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  return `${month >= 9 ? year : year - 1}-09-01`;
}

const quote = (value: string) => value.replace(/[\r\n\x00-\x1f\x7f]/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"');

/** "90+30" (minutes + seconds per move) → PGN's "5400+30"; null when it isn't in that form. */
export function toPgnTimeControl(timeControl: string | null): string | null {
  const match = timeControl?.trim().match(/^(\d+)(?:\s*\+\s*(\d+))?$/);
  if (!match) return null;
  const base = Number(match[1]) * 60;
  return match[2] ? `${base}+${match[2]}` : String(base);
}

function players(game: Game, ownerName: string) {
  return game.colour === 'white'
    ? { white: ownerName, black: game.opponent.name, whiteRating: game.playerRating, blackRating: game.opponentRating }
    : { white: game.opponent.name, black: ownerName, whiteRating: game.opponentRating, blackRating: game.playerRating };
}

/** One game as PGN: the Seven Tag Roster, extra tags when known, then the moves. */
export function toPgn(game: Game, ownerName: string): string {
  const { white, black, whiteRating, blackRating } = players(game, ownerName);
  const opening = getGameOpening(game);
  const timeControl = toPgnTimeControl(game.timeControl);
  // "Elo" tags are for FIDE ratings; ECF ratings get their own tags.
  const ratingTag = game.ratingSystem === 'FIDE' ? 'Elo' : game.ratingSystem === 'ECF' ? 'ECF' : null;

  const tags: [string, string | number | null][] = [
    ['Event', game.eventName ?? '?'],
    ['Site', '?'],
    ['Date', game.playedOn.replace(/-/g, '.')],
    ['Round', game.round ?? '?'],
    ['White', white],
    ['Black', black],
    ['Result', game.result],
    [`White${ratingTag}`, ratingTag ? whiteRating : null],
    [`Black${ratingTag}`, ratingTag ? blackRating : null],
    ['TimeControl', timeControl],
    ['ECO', opening?.eco ?? null],
    ['Opening', opening?.name ?? null],
    ['Variation', opening?.variation ?? null],
  ];
  const header = tags
    .filter(([, value]) => value !== null && value !== undefined)
    .map(([name, value]) => `[${name} "${quote(String(value))}"]`)
    .join('\n');

  return `${header}\n\n${formatMovetext(game.moves, game.result)}\n`;
}

/** Numbered moves and the result, wrapped at 80 characters as PGN recommends. */
export function formatMovetext(moves: readonly string[], result: string): string {
  const tokens: string[] = [];
  moves.forEach((move, index) => {
    if (index % 2 === 0) tokens.push(`${index / 2 + 1}.`);
    tokens.push(move);
  });
  tokens.push(result);

  const lines: string[] = [];
  let line = '';
  for (const token of tokens) {
    if (line && line.length + 1 + token.length > 80) {
      lines.push(line);
      line = token;
    } else {
      line = line ? `${line} ${token}` : token;
    }
  }
  lines.push(line);
  return lines.join('\n');
}

export function toPgnCollection(games: Game[], ownerName: string): string {
  return games.map((game) => toPgn(game, ownerName)).join('\n');
}

const CSV_COLUMNS = [
  'Date',
  'Event',
  'Round',
  'White',
  'Black',
  'Result',
  'Your colour',
  'Your result',
  'Opponent',
  'Opponent username',
  'Your rating',
  'Opponent rating',
  'Rating system',
  'Time control',
  'ECO',
  'Opening',
  'Moves',
] as const;

const csvCell = (value: string | number | null) => {
  let text = value === null ? '' : String(value);
  // CSV quoting alone does not stop spreadsheets evaluating imported names as formulas.
  if (typeof value === 'string' && (/^[\s\x00-\x1f]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text))) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Results and details only (no moves), one row per game. */
export function toCsv(games: Game[], ownerName: string): string {
  const rows = games.map((game) => {
    const { white, black } = players(game, ownerName);
    const opening = getGameOpening(game);
    return [
      game.playedOn,
      game.eventName,
      game.round,
      white,
      black,
      game.result,
      game.colour === 'white' ? 'White' : 'Black',
      OUTCOME_LABELS[getGameOutcome(game)],
      game.opponent.name,
      game.opponentUsername,
      game.playerRating,
      game.opponentRating,
      game.ratingSystem,
      game.timeControl,
      opening?.eco ?? game.eco,
      opening && (opening.variation ? `${opening.name}: ${opening.variation}` : opening.name),
      Math.ceil(game.moves.length / 2) || null,
    ].map(csvCell);
  });
  return [CSV_COLUMNS.join(','), ...rows.map((row) => row.join(','))].join('\r\n') + '\r\n';
}
