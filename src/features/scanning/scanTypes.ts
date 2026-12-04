// Summary, review and problem types describe the future scanning service's
// output; they back the mocked result/review screens for now.

/** Summary shown once a scoresheet has been read. */
export interface ScanSummary {
  movesFound: number;
  readClearly: number;
  needsChecking: number;
  explanation: string;
}

/** A move the reader was unsure about and needs the player to confirm. */
export interface MoveToReview {
  id: string;
  heading: string;
  reason: string;
  /** What appears to be written on the sheet. */
  writtenText: string;
  page: number;
  /** Ply index (into the draft game's plies) of the position before this move. */
  positionPly: number;
  positionLabel: string;
  candidates: { move: string; isLegal: boolean }[];
}

export interface ScanProblem {
  title: string;
  description: string;
  unreadableNote: string;
  movesKept: number;
}

/** A scoresheet photo on the device, before it is sent to the scanning service. */
export interface ScoresheetPage {
  uri: string;
  mimeType: string;
}
