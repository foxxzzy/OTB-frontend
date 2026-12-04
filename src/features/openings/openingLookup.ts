// Local, engine-free opening identification.
//
// Uses the lichess chess-openings dataset (CC0), prebuilt into positions by
// scripts/build-openings.mjs. A game is replayed with chess.js and each
// position is looked up by EPD, so transpositions resolve to the same
// opening; the deepest named position wins. No network, service or engine.
//
// Callers only see ECO codes and names; the dataset format stays in here.

import { Chess } from 'chess.js';

import { OPENING_ENTRIES, OPENING_MAX_PLY, type OpeningEntry } from './data/openings.generated';
import type { OpeningMatch, OpeningName } from './openingTypes';

const ECO_PATTERN = /^[A-E]\d{2}$/;

/** Normalises user input to an ECO code ("b90" → "B90"); null if invalid. */
export function normaliseEco(input: string): string | null {
  const code = input.trim().toUpperCase();
  return ECO_PATTERN.test(code) ? code : null;
}

let indexes: { byEpd: Map<string, OpeningEntry>; byEco: Map<string, OpeningEntry> } | null = null;

// Built on first use rather than at import, so screens that never show an
// opening don't pay for it.
function getIndexes() {
  if (indexes) return indexes;
  const byEpd = new Map<string, OpeningEntry>();
  const byEco = new Map<string, OpeningEntry>();
  for (const entry of OPENING_ENTRIES) {
    byEpd.set(entry[3], entry);
    // The shallowest line for a code is its most general name.
    const current = byEco.get(entry[0]);
    if (!current || entry[2] < current[2]) byEco.set(entry[0], entry);
  }
  indexes = { byEpd, byEco };
  return indexes;
}

function toOpeningName([eco, fullName]: OpeningEntry): OpeningName {
  const separator = fullName.indexOf(':');
  if (separator === -1) return { eco, name: fullName, variation: null };
  return { eco, name: fullName.slice(0, separator).trim(), variation: fullName.slice(separator + 1).trim() || null };
}

const toEpd = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

/**
 * The deepest named opening reached by `moves` (SAN, from the standard
 * starting position). Stops at the first illegal move or once past the
 * deepest listed position. Null when no position is named (e.g. no moves).
 */
export function classifyOpening(moves: readonly string[]): OpeningMatch | null {
  const { byEpd } = getIndexes();
  const chess = new Chess();
  let deepest: OpeningMatch | null = null;
  const limit = Math.min(moves.length, OPENING_MAX_PLY);
  for (let ply = 1; ply <= limit; ply += 1) {
    try {
      chess.move(moves[ply - 1]);
    } catch {
      break;
    }
    const entry = byEpd.get(toEpd(chess.fen()));
    if (entry) deepest = { ...toOpeningName(entry), matchedPly: ply };
  }
  return deepest;
}

/** The most general name for an ECO code, for games stored without moves. */
export function lookupEco(eco: string | null): OpeningName | null {
  if (!eco) return null;
  const entry = getIndexes().byEco.get(eco);
  return entry ? toOpeningName(entry) : null;
}

// Games are re-rendered often; classify each move list once.
const matchCache = new Map<string, OpeningMatch | null>();
const MATCH_CACHE_LIMIT = 500;

/**
 * The opening to show for a game. Final moves are the source of truth; the
 * stored `eco` is only used for games without moves (entered by hand).
 */
export function getGameOpening(game: { moves: readonly string[]; eco: string | null }): OpeningName | null {
  if (game.moves.length === 0) return lookupEco(game.eco);
  const key = game.moves.slice(0, OPENING_MAX_PLY).join(' ');
  if (!matchCache.has(key)) {
    if (matchCache.size >= MATCH_CACHE_LIMIT) matchCache.clear();
    matchCache.set(key, classifyOpening(game.moves));
  }
  return matchCache.get(key) ?? lookupEco(game.eco);
}

/** "Sicilian Defense: Najdorf Variation", or the family alone. */
export function formatOpeningName(opening: OpeningName): string {
  return opening.variation ? `${opening.name}: ${opening.variation}` : opening.name;
}
