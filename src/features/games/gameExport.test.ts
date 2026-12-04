import { formatMovetext, seasonStart, selectGamesForExport, toCsv, toPgn, toPgnTimeControl } from './gameExport';
import type { Game } from './gameTypes';

const game = (overrides: Partial<Game> = {}): Game => ({
  id: 'g1',
  opponent: { id: 'p1', name: 'Alice "Ace" Smith', ecfCode: null, fideId: null, createdBy: null },
  opponentUsername: null,
  colour: 'black',
  result: '0-1',
  playedOn: '2026-09-20',
  eventId: null,
  eventName: 'Surrey League',
  round: '3',
  timeControl: '90+30',
  ratingSystem: 'FIDE',
  playerRating: 1850,
  opponentRating: 1910,
  eco: null,
  moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
  scanId: null,
  scoresheetPageCount: 0,
  ...overrides,
});

describe('toPgn', () => {
  it('keeps control characters in names inside one PGN header line', () => {
    expect(toPgn(game({ eventName: 'Event\n[Fake "tag"]\r\u0000' }), 'Sam')).toContain('[Event "Event [Fake \\"tag\\"]  "]');
  });
  it('writes the tag roster from the owner’s point of view, then the moves', () => {
    expect(toPgn(game(), 'Sam Jones')).toBe(
      [
        '[Event "Surrey League"]',
        '[Site "?"]',
        '[Date "2026.09.20"]',
        '[Round "3"]',
        '[White "Alice \\"Ace\\" Smith"]',
        '[Black "Sam Jones"]',
        '[Result "0-1"]',
        '[WhiteElo "1910"]',
        '[BlackElo "1850"]',
        '[TimeControl "5400+30"]',
        '[ECO "B90"]',
        '[Opening "Sicilian Defense"]',
        '[Variation "Najdorf Variation"]',
        '',
        '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 0-1',
        '',
      ].join('\n'),
    );
  });

  it('uses ECF tags for ECF ratings and leaves out what isn’t known', () => {
    const pgn = toPgn(game({ ratingSystem: 'ECF', eventName: null, round: null, timeControl: 'rapid', moves: [] }), 'Sam');
    expect(pgn).toContain('[WhiteECF "1910"]');
    expect(pgn).toContain('[Event "?"]');
    expect(pgn).not.toContain('TimeControl');
    expect(pgn).not.toContain('ECO');
    expect(pgn.endsWith('\n\n0-1\n')).toBe(true);
  });
});

describe('formatMovetext', () => {
  it('wraps long games at 80 characters', () => {
    const moves = Array.from({ length: 60 }, (_, index) => (index % 2 === 0 ? 'Nf3' : 'Nf6'));
    const lines = formatMovetext(moves, '1/2-1/2').split('\n');
    expect(lines.length).toBeGreaterThan(1);
    expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(80);
  });
});

describe('toPgnTimeControl', () => {
  it('converts minutes + increment to seconds', () => {
    expect(toPgnTimeControl('90+30')).toBe('5400+30');
    expect(toPgnTimeControl('60')).toBe('3600');
    expect(toPgnTimeControl('G/90')).toBeNull();
  });
});

describe('toCsv', () => {
  it.each(['=1+1', '+1+1', '-1+1', '@SUM(A1)', '  =1+1', '\t=1+1', '\r=1+1'])('neutralises spreadsheet formulas in metadata: %j', (eventName) => {
    expect(toCsv([game({ eventName })], 'Sam')).toContain(`'${eventName}`);
  });
  it('writes a header and one escaped row per game', () => {
    const [header, row] = toCsv([game()], 'Sam Jones').split('\r\n');
    expect(header.startsWith('Date,Event,Round,White,Black,Result')).toBe(true);
    expect(row).toBe(
      '2026-09-20,Surrey League,3,"Alice ""Ace"" Smith",Sam Jones,0-1,Black,Win,"Alice ""Ace"" Smith",,1850,1910,FIDE,90+30,B90,Sicilian Defense: Najdorf Variation,5',
    );
  });
});

describe('selectGamesForExport', () => {
  const games = [game({ id: 'a', playedOn: '2024-05-01' }), game({ id: 'b', playedOn: '2026-08-31' }), game({ id: 'c', playedOn: '2025-10-02' })];

  it('selects by range, oldest first', () => {
    expect(selectGamesForExport(games, 'all', '2026-10-04').map((g) => g.id)).toEqual(['a', 'c', 'b']);
    expect(selectGamesForExport(games, 'lastYear', '2026-10-04').map((g) => g.id)).toEqual(['b']);
    expect(selectGamesForExport(games, 'thisSeason', '2026-10-04').map((g) => g.id)).toEqual([]);
    expect(selectGamesForExport(games, 'thisSeason', '2026-08-31').map((g) => g.id)).toEqual(['c', 'b']);
  });

  it('starts the season on 1 September', () => {
    expect(seasonStart('2026-09-01')).toBe('2026-09-01');
    expect(seasonStart('2026-03-15')).toBe('2025-09-01');
  });
});
