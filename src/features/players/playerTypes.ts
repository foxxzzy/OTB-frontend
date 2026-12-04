export type RatingSystem = 'ECF' | 'FIDE';

export interface Rating {
  value: number;
  system: RatingSystem;
}

/** A chess identity (one row in `players`). Most players are not app users. */
export interface Player {
  id: string;
  name: string;
  ecfCode: string | null;
  fideId: string | null;
  /** Profile that entered this player manually, if any. */
  createdBy: string | null;
}

/**
 * Manual players have no ECF/FIDE identity; their creator may rename them.
 * Identified players are maintained by trusted backend logic only.
 */
export function isManualPlayer(player: Pick<Player, 'ecfCode' | 'fideId'>): boolean {
  return player.ecfCode === null && player.fideId === null;
}
