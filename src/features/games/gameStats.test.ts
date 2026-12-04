import { toGameResult, getGameOutcome } from './gameOutcome';
import {
  getAverageGameLength,
  getColourRecords,
  getMonthRecord,
  getOpeningRecords,
  getOpponentTendencies,
  getRecentForm,
  getScorePercent,
  summariseRecord,
} from './gameStats';
import type { GameResult, PieceColour } from './gameTypes';

type TestGame = { colour: PieceColour; result: GameResult; playedOn: string; eco: string | null; moves: string[] };

const game = (overrides: Partial<TestGame> = {}): TestGame => ({
  colour: 'white',
  result: '1-0',
  playedOn: '2026-09-27',
  eco: null,
  moves: [],
  ...overrides,
});

describe('getGameOutcome', () => {
  it('derives the outcome from the owner’s colour and the result', () => {
    expect(getGameOutcome(game({ colour: 'white', result: '1-0' }))).toBe('win');
    expect(getGameOutcome(game({ colour: 'black', result: '1-0' }))).toBe('loss');
    expect(getGameOutcome(game({ colour: 'black', result: '0-1' }))).toBe('win');
    expect(getGameOutcome(game({ colour: 'white', result: '1/2-1/2' }))).toBe('draw');
  });

  it('round-trips with toGameResult', () => {
    for (const colour of ['white', 'black'] as const) {
      for (const outcome of ['win', 'draw', 'loss'] as const) {
        expect(getGameOutcome({ colour, result: toGameResult(outcome, colour) })).toBe(outcome);
      }
    }
  });
});

describe('summariseRecord / getScorePercent', () => {
  it('counts wins, draws and losses', () => {
    const record = summariseRecord([game(), game({ result: '1/2-1/2' }), game({ result: '0-1' }), game()]);
    expect(record).toEqual({ games: 4, wins: 2, draws: 1, losses: 1 });
    expect(getScorePercent(record)).toBe(63); // (2 + 0.5) / 4
  });

  it('has no score without games', () => {
    expect(summariseRecord([])).toEqual({ games: 0, wins: 0, draws: 0, losses: 0 });
    expect(getScorePercent(summariseRecord([]))).toBeNull();
  });
});

describe('getRecentForm', () => {
  it('returns the latest outcomes oldest first', () => {
    const newestFirst = [game({ result: '0-1' }), game({ result: '1/2-1/2' }), game()];
    expect(getRecentForm(newestFirst, 2)).toEqual(['draw', 'loss']);
  });
});

describe('getMonthRecord', () => {
  it('only counts games in the current calendar month', () => {
    const games = [game({ playedOn: '2026-09-01' }), game({ playedOn: '2026-09-30', result: '0-1' }), game({ playedOn: '2026-08-31' })];
    expect(getMonthRecord(games, '2026-09-15')).toEqual({ games: 2, wins: 1, draws: 0, losses: 1 });
  });
});

describe('getColourRecords', () => {
  it('splits results by the owner’s colour', () => {
    const records = getColourRecords([game(), game({ colour: 'black', result: '1-0' })]);
    expect(records.white.wins).toBe(1);
    expect(records.black.losses).toBe(1);
  });
});

describe('getAverageGameLength', () => {
  it('averages full moves over games with moves only', () => {
    const games = [game({ moves: ['e4', 'e5', 'Nf3'] }), game({ moves: ['d4', 'd5'] }), game({ moves: [] })];
    expect(getAverageGameLength(games)).toBe(2); // (2 + 1) / 2 → 1.5 rounds to 2
    expect(getAverageGameLength([game()])).toBeNull();
  });
});

describe('getOpeningRecords', () => {
  it('groups by opening family and colour, most played first', () => {
    const records = getOpeningRecords([
      game({ eco: 'B90',moves:['e4','c5'] }),
      game({ eco: 'B22', result: '0-1',moves:['e4','c5','c3'] }),
      game({ eco: 'B90', colour: 'black', result: '0-1',moves:['e4','c5'] }),
      game({ eco: 'A45',moves:['d4','Nf6'] }),
      game({ eco: null }),
    ]);
    expect(records[0]).toMatchObject({ name: 'Sicilian Defense', side: 'white', wins: 1, losses: 1 });
    expect(records).toContainEqual(expect.objectContaining({ name: 'Sicilian Defense', side: 'black', wins: 1 }));
    expect(records).toContainEqual(expect.objectContaining({ name: 'Indian Defense', side: 'white' }));
    expect(records).toHaveLength(3);
  });

  it('names games with moves from the moves, not the stored code', () => {
    const records = getOpeningRecords([game({ eco: 'A45', moves: ['e4', 'e6'] })]);
    expect(records).toEqual([expect.objectContaining({ name: 'French Defense' })]);
  });
  it('updates opening statistics from edited moves and includes actual classified ECO codes',()=>{
    const before=getOpeningRecords([game({eco:'A45',moves:['e4','e6']})]);
    const after=getOpeningRecords([game({eco:'A45',moves:['d4','d5']})]);
    expect(before[0]?.name).toBe('French Defense');
    expect(before[0]?.ecoCodes?.length).toBeGreaterThan(0);
    expect(after[0]?.name).not.toBe(before[0]?.name);
    expect(after[0]?.wins).toBe(1);
  });
  it('excludes results with no recorded moves, even with a hand-entered ECO',()=>{
    expect(getOpeningRecords([game({eco:'B90',moves:[]})])).toEqual([]);
  });
});

describe('getOpponentTendencies', () => {
  it('describes openings from the opponent’s side and average length', () => {
    const tendencies = getOpponentTendencies([
      game({ eco: 'B90', moves: ['e4', 'c5'] }),
      game({ eco: 'B33', moves: ['e4', 'c5', 'Nf3', 'Nc6'] }),
    ]);
    expect(tendencies).toEqual([
      { label: 'Sicilian Defense as Black', value: '2 games' },
      { label: 'Average game length', value: '2 moves' },
    ]);
  });
});
