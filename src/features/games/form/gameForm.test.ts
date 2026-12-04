import { emptyGameForm, gameToForm, toGameInput, type GameFormValues } from './gameForm';

const TODAY = '2026-09-29';

const filled = (overrides: Partial<GameFormValues> = {}): GameFormValues => ({
  ...emptyGameForm(TODAY),
  opponent: { kind: 'player', playerId: 'player-1', name: 'Daniel Kovács' },
  ...overrides,
});

describe('toGameInput', () => {
  it('saving has no sharing choice or publication configuration',()=>{
    const result=toGameInput(filled(),TODAY);expect(result.ok).toBe(true);
    if(result.ok){expect(result.input).not.toHaveProperty('visibility');expect(result.input).not.toHaveProperty('sharedClubIds');}
  });
  it('builds a game input from valid values', () => {
    const result = toGameInput(
      filled({ colour: 'black', outcome: 'win', eventName: '  League ', playerRating: '1842', eco: 'b90', ratingSystem: 'ECF' }),
      TODAY,
    );
    expect(result).toEqual({
      ok: true,
      input: {
              opponent: { kind: 'player', playerId: 'player-1', name: 'Daniel Kovács' },
        colour: 'black',
        result: '0-1',
        playedOn: TODAY,
        eventName: 'League',
        round: null,
        timeControl: null,
        ratingSystem: 'ECF',
        playerRating: 1842,
        opponentRating: null,
        eco: 'B90',
      },
    });
  });

  it('requires an opponent', () => {
    expect(toGameInput(filled({ opponent: null }), TODAY)).toEqual({ ok: false, message: 'Choose your opponent.' });
  });

  it('rejects invalid and future dates', () => {
    expect(toGameInput(filled({ playedOn: '2026-02-30' }), TODAY).ok).toBe(false);
    expect(toGameInput(filled({ playedOn: '29/09/2026' }), TODAY).ok).toBe(false);
    expect(toGameInput(filled({ playedOn: '2026-09-30' }), TODAY).ok).toBe(false);
  });

  it('rejects ratings that are not plausible whole numbers', () => {
    expect(toGameInput(filled({ playerRating: '18.5' }), TODAY).ok).toBe(false);
    expect(toGameInput(filled({ opponentRating: '9999' }), TODAY).ok).toBe(false);
  });

  it('rejects malformed ECO codes', () => {
    expect(toGameInput(filled({ eco: 'Z12' }), TODAY).ok).toBe(false);
  });

  it('stores "Unrated" as no rating system', () => {
    const result = toGameInput(filled({ ratingSystem: 'none' }), TODAY);
    expect(result.ok && result.input.ratingSystem).toBeNull();
  });
});

describe('toGameInput without ECO', () => {
  it('leaves the ECO out entirely when the opening comes from moves', () => {
    const values: GameFormValues = { ...emptyGameForm('2026-09-29'), opponent: { kind: 'player', playerId: 'p1', name: 'A' }, eco: 'not a code' };
    const result = toGameInput(values, '2026-09-29', { includeEco: false });
    expect(result.ok).toBe(true);
    if (result.ok) expect('eco' in result.input).toBe(false);
  });
});

describe('gameToForm', () => {
  it('keeps an app-user opponent as a user, with their player row', () => {
    const values = gameToForm({
      id: 'g1',
      opponent: { id: 'p9', name: 'George Fodor', ecfCode: null, fideId: null, createdBy: 'me' },
      opponentUsername: 'gfod',
      colour: 'white',
      result: '1-0',
      playedOn: '2026-09-01',
      eventId: null,
      eventName: null,
      round: null,
      timeControl: null,
      ratingSystem: null,
      playerRating: null,
      opponentRating: null,
      eco: null,
      moves: [],
      scanId: null,
      scoresheetPageCount: 0,
    });
    expect(values.opponent).toEqual({ kind: 'user', username: 'gfod', displayName: 'George Fodor', playerId: 'p9' });
  });
});
