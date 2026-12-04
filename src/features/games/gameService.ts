// Client for the Rust service, which owns adding games.
//
// The app never inserts a game itself. It sends the game's details, and any
// scoresheet photos, to the service; the service creates the game (and, when
// there are photos, stores them, creates the `scans` row and reads the moves).
// The app keeps direct Supabase access only for editing and deleting games
// that already exist.

import type { ScoresheetPage } from '@/features/scanning/scanTypes';

import type { GameInput } from './gameTypes';

export class GameServiceError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'GameServiceError';
  }
}

export interface NewGameSubmission {
  /** Always required: the service rejects a game without its details. */
  details: GameInput;
  /** Scoresheet photos in page order; empty when entered by hand. */
  pages: ScoresheetPage[];
}

const NOT_CONNECTED = 'Adding games isn’t available yet. Nothing has been sent or saved.';

/**
 * Asks the service to create a game, returning its id.
 *
 * Not connected yet: the service's endpoint and contract don't exist, so this
 * always fails without sending anything. Replace the body with the real
 * request (mapping `details` to the service's format) once they do.
 */
export async function addGame(submission: NewGameSubmission): Promise<{ gameId: string }> {
  void submission;
  throw new GameServiceError(NOT_CONNECTED);
}

/**
 * Sends scoresheet photos for a game that already exists but has no moves,
 * for the service to read the moves into it. Not connected yet, like `addGame`.
 */
export async function addScoresheetToGame({ pages }: { gameId: string; pages: ScoresheetPage[] }): Promise<void> {
  if (pages.length === 0) throw new GameServiceError('Add at least one page first.');
  throw new GameServiceError('Reading scoresheets isn’t available yet. Your photos haven’t been sent anywhere.');
}
