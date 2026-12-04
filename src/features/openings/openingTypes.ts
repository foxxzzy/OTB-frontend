export type OpeningSide = 'white' | 'black';

/** A named opening from the local ECO dataset. */
export interface OpeningName {
  eco: string;
  /** Opening family, e.g. "Sicilian Defense". */
  name: string;
  /** Everything after the family, e.g. "Najdorf Variation, English Attack"; null for the main line. */
  variation: string | null;
}

/** The deepest dataset position a game's moves reached. */
export interface OpeningMatch extends OpeningName {
  /** Ply at which the game was last in a named position (1 = White's first move). */
  matchedPly: number;
}

/** The user's results with one opening family and colour, derived from their games. */
export interface OpeningRecord {
  ecoCodes?: string[];
  name: string;
  side: OpeningSide;
  wins: number;
  draws: number;
  losses: number;
}
