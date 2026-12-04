import type { MoveToReview, ScanProblem, ScanSummary } from '@/features/scanning/scanTypes';

// MOCK-ONLY: results of the scoresheet reader (Rust service, not built yet).
// These fixed values back the review/result/confirm screens, which are not
// reachable from the real upload flow until processing exists. The real
// upload flow creates `scans` rows and Storage objects (features/scanning).

/** The game the mocked scan "produces", shown on the confirm screen. */
export const scannedGameDraft = {
  white: 'Alex Thompson',
  black: 'Daniel Kovács',
  result: '1-0' as const,
  moveCount: 41,
  opening: 'Sicilian Defence, Najdorf · B90',
  details: [
    { label: 'Event', value: 'Surrey County Chess League' },
    { label: 'Date', value: '27 September 2026' },
    { label: 'Your colour', value: 'White' },
  ],
};

export const scanSummary: ScanSummary = {
  movesFound: 47,
  readClearly: 44,
  needsChecking: 3,
  explanation: 'Three moves were written over or ambiguous. Pick the right one and the game is yours.',
};

export const movesToReview: MoveToReview[] = [
  {
    id: 'r1',
    heading: "Black's 28th move",
    reason: 'Written over — the first letter could be a bishop or a rook.',
    writtenText: 'Bc6',
    page: 1,
    positionPly: 55,
    positionLabel: 'Position after 28.d6',
    candidates: [
      { move: 'Bc6', isLegal: true },
      { move: 'Rc8', isLegal: true },
    ],
  },
  {
    id: 'r2',
    heading: "Black's 31st move",
    reason: 'Two squares are smudged together.',
    writtenText: 'Bd5',
    page: 2,
    positionPly: 61,
    positionLabel: 'Position after 31.Bf5',
    candidates: [
      { move: 'Bd5', isLegal: true },
      { move: 'Bd7', isLegal: true },
    ],
  },
  {
    id: 'r3',
    heading: "Black's 36th move",
    reason: 'The capture symbol is unclear.',
    writtenText: 'Rxd7',
    page: 2,
    positionPly: 71,
    positionLabel: 'Position after 36.Qxg6',
    candidates: [
      { move: 'Rxd7', isLegal: true },
      { move: 'Rxd5', isLegal: false },
    ],
  },
];

export const scanProblem: ScanProblem = {
  title: "We couldn't read this page clearly",
  description: 'The lower half of page 2 is blurred. A steadier photo, or a bit more light, usually sorts it.',
  unreadableNote: 'moves 31–47 unreadable',
  movesKept: 30,
};
