import { filterTournaments, getTournamentDateFilters, isUpcomingTournament } from './filterTournaments';
import { classifyTimeControl, describeSection, formatEntryFee, formatEventBadge, formatEventDates, formatEventRating, formatEventTimeControl, formatStartTime, formatShortDate, parseSections } from './formatTournament';
import type { Tournament } from './tournamentTypes';

test('shared date cards use the event timezone across midnight and fall back safely for an unknown zone', () => {
  expect(formatEventBadge('2026-06-30T23:30:00Z', 'Europe/London')).toEqual({ month: 'JUL', day: '1', weekday: 'WED' });
  expect(formatEventBadge('2026-06-30T23:30:00Z', 'UTC')).toEqual({ month: 'JUN', day: '30', weekday: 'TUE' });
  expect(formatEventBadge('2026-06-30T23:30:00Z', 'Invalid/Zone').day).toBe('1');
});

describe('classifyTimeControl', () => {
  it('uses base time plus 60 moves of increment', () => {
    expect(classifyTimeControl('90+30')).toBe('Standard');
    expect(classifyTimeControl('45+15')).toBe('Standard');
    expect(classifyTimeControl('15+10')).toBe('Rapid');
    expect(classifyTimeControl('3+2')).toBe('Blitz');
    expect(classifyTimeControl('G/60')).toBeNull();
    expect(classifyTimeControl(null)).toBeNull();
  });
});

describe('formatEntryFee', () => {
  it('formats pence', () => {
    expect(formatEntryFee(1500)).toBe('£15');
    expect(formatEntryFee(1250)).toBe('£12.50');
    expect(formatEntryFee(0)).toBe('Free');
    expect(formatEntryFee(null)).toBeNull();
  });
});

describe('formatEventDates', () => {
  it('shows one day, or a range for multi-day events (UK time)', () => {
    expect(formatEventDates('2026-10-11T09:00:00Z', null)).toBe('Sunday 11 October');
    expect(formatEventDates('2026-10-10T09:00:00Z', '2026-10-11T17:00:00Z')).toBe('Sat 10 – Sunday 11 October');
  });
});

describe('parseSections', () => {
  it('reads the documented shape and skips anything else', () => {
    const sections = parseSections([
      { name: 'U2000', rules: [{ system: 'ECF', max: 1999 }] },
      { name: 'Open', rules: [] },
      { rules: [] },
      'junk',
    ]);
    expect(sections).toEqual([
      { name: 'U2000', rules: [{ system: 'ECF', min: null, max: 1999 }] },
      { name: 'Open', rules: [] },
    ]);
    expect(describeSection(sections[0])).toBe('ECF up to 1999');
    expect(describeSection(sections[1])).toBe('Open to all');
    expect(parseSections(null)).toEqual([]);
  });
});

describe('filterTournaments', () => {
  beforeEach(() => { jest.useFakeTimers(); jest.setSystemTime(new Date('2026-10-10T12:00:00Z')); });
  afterEach(() => jest.useRealTimers());
  const event = (id: string, changes: Partial<Tournament> = {}): Tournament => ({
    id,
    name: `Event ${id}`,
    startsAt: '2026-10-11T09:00:00Z',
    endsAt: null,
    venue: 'Kingston',
    rounds: 5,
    timeControl: '15+10',
    type: 'Rapid',
    ratingSystems: ['ECF'],
    entryFeePence: 1500,
    entriesCloseOn: null,
    organiser: null,
    entryUrl: null,
    sourceUrl: null,
    sections: [],
    ...changes,
  });
  const events = [event('a'), event('b', { type: 'Standard', entryFeePence: 3000, venue: 'Richmond' }), event('c', { entryFeePence: null })];
  const plans = new Map([['b', { saved: false, going: true }]]);

  it('filters by plan, type, fee and search', () => {
    expect(filterTournaments(events, plans, 'Saved', '').map((e) => e.id)).toEqual(['b']);
    expect(filterTournaments(events, plans, 'Rapid', '').map((e) => e.id)).toEqual(['a', 'c']);
    expect(filterTournaments(events, plans, '£35 and below', '').map((e) => e.id)).toEqual(['a', 'b']);
    expect(filterTournaments([event('limit', { entryFeePence: 3500 }), event('above', { entryFeePence: 3501 })], plans, '£35 and below', '').map((e) => e.id)).toEqual(['limit']);
    expect(filterTournaments(events, plans, 'All', 'richmond').map((e) => e.id)).toEqual(['b']);
  });

  it('combines search with every chip and clearing restores the whole loaded dataset', () => {
    const all = [...events, event('multi', { types: ['Standard', 'Rapid', 'Blitz'], type: null, venue: 'Richmond' })];
    expect(filterTournaments(all, plans, 'Rapid', 'richmond').map((entry) => entry.id)).toEqual(['multi']);
    expect(filterTournaments(all, plans, 'Standard', 'richmond').map((entry) => entry.id)).toEqual(['b', 'multi']);
    expect(filterTournaments(all, plans, 'Blitz', ' RICHMOND ').map((entry) => entry.id)).toEqual(['multi']);
    expect(filterTournaments(all, plans, 'Saved', 'richmond').map((entry) => entry.id)).toEqual(['b']);
    expect(filterTournaments(all, plans, '£35 and below', 'richmond').map((entry) => entry.id)).toEqual(['b', 'multi']);
    expect(filterTournaments(all, plans, 'All', '')).toEqual(all);
    const many = Array.from({ length: 250 }, (_, index) => event(String(index)));
    expect(filterTournaments(many, plans, 'Rapid', 'Event 249').map((entry) => entry.id)).toEqual(['249']);
  });

  it('shows unknown metadata honestly and formats all published time controls', () => {
    expect(formatEventRating(event('unknown', { ratingSystems: [], ratingStatus: 'unknown' }))).toBe('Rating not specified');
    expect(formatEventRating(event('unrated', { ratingSystems: [], ratingStatus: 'unrated' }))).toBe('Unrated');
    expect(formatEventTimeControl(event('multi', { type: null, types: ['Standard', 'Rapid', 'Blitz'], timeControl: null }))).toBe('Standard · Rapid · Blitz');
    expect(formatStartTime('2026-07-01T09:00:00Z')).toBe('10:00');
    expect(formatEventDates('2026-10-23T23:00:00Z', '2026-11-01T23:59:59Z')).toBe('Sat 24 – Sunday 1 November');
  });

  it('excludes ended events and keeps live multi-day and all-day events in start order', () => {
    const now = new Date('2026-10-29T12:00:00Z');
    const past = event('past', { startsAt: '2026-10-28T09:00:00Z', endsAt: '2026-10-28T17:00:00Z' });
    const finishedToday = event('finished', { startsAt: '2026-10-29T09:00:00Z', endsAt: '2026-10-29T11:00:00Z' });
    const ongoing = event('ongoing', { startsAt: '2026-10-24T09:00:00Z', endsAt: '2026-11-01T17:00:00Z' });
    const upcoming = event('upcoming', { startsAt: '2026-11-01T09:00:00Z' });
    const later = event('later', { startsAt: '2026-11-02T09:00:00Z' });
    const allDay = event('all-day', { allDay: true, startsAt: '2026-10-29T00:00:00Z', endsAt: '2026-10-30T00:00:00Z' });
    expect(filterTournaments([later, past, finishedToday, ongoing, allDay, upcoming], new Map(), 'All', '', undefined, now).map((entry) => entry.id)).toEqual(['ongoing', 'all-day','upcoming', 'later']);
    expect(isUpcomingTournament(event('missing-end', { startsAt: '2026-10-28T09:00:00Z' }), now)).toBe(false);
    expect(isUpcomingTournament(event('today', { startsAt: '2026-10-29T09:00:00Z' }), now)).toBe(false);
  });

  it('combines month/date ranges with type, fee, saved and search, including multi-month events', () => {
    const now = new Date('2026-10-29T12:00:00Z');
    const dates = getTournamentDateFilters(now);
    const october = dates.find((filter) => filter.id === '2026-10')!;
    const november = dates.find((filter) => filter.id === '2026-11')!;
    const octoberEvent = event('oct', { startsAt: '2026-10-30T09:00:00Z' });
    const novemberEvent = event('nov', { startsAt: '2026-11-05T09:00:00Z' });
    const multiMonth = event('multi', { startsAt: '2026-10-30T09:00:00Z', endsAt: '2026-11-02T17:00:00Z' });
    const all = [octoberEvent, novemberEvent, multiMonth];
    const saved = new Map([['nov', { saved: true, going: false }]]);
    expect(filterTournaments(all, saved, 'All', '', october, now).map((entry) => entry.id)).toEqual(['oct', 'multi']);
    expect(filterTournaments(all, saved, 'Rapid', 'kingston', november, now).map((entry) => entry.id)).toEqual(['multi','nov']);
    expect(filterTournaments(all, saved, 'Saved', 'kingston', november, now).map((entry) => entry.id)).toEqual(['nov']);
    expect(filterTournaments(all, saved, '£35 and below', '', november, now).map((entry) => entry.id)).toEqual(['multi','nov']);
    expect(filterTournaments(all, saved, 'All', '', dates[0], now)).toEqual([octoberEvent, multiMonth, novemberEvent]);
    expect(dates.find((filter) => filter.id === 'week')?.to).toBe('2026-11-01');
    expect(dates.at(-1)).toMatchObject({ id: '2026-11', label: 'Next month', to: '2026-11-30' });
  });

  it('handles leap months, year rollovers and British Summer Time at month boundaries', () => {
    const february = getTournamentDateFilters(new Date('2028-01-15T12:00:00Z')).find((filter) => filter.id === '2028-02');
    expect(february?.to).toBe('2028-02-29');
    expect(getTournamentDateFilters(new Date('2026-12-31T12:00:00Z')).find((filter) => filter.id === '2027-01')?.label).toBe('Next month');
    const now = new Date('2026-06-30T22:00:00Z');
    const july = getTournamentDateFilters(now).find((filter) => filter.id === '2026-07');
    const julyLocal = event('bst', { startsAt: '2026-06-30T23:30:00Z', endsAt: '2026-07-01T01:00:00Z' });
    expect(filterTournaments([julyLocal], new Map(), 'All', '', july, now)).toEqual([julyLocal]);
  });
});

test('personal event end timestamps render as dates without appending a second time',()=>{
 expect(formatShortDate('2030-11-05T22:30:00+00:00')).toBe('5 November');
 expect(formatShortDate('2030-07-05T23:30:00Z')).toBe('6 July');
 expect(formatShortDate('2030-11-05')).toBe('5 November');
});

test('end timestamps respect the event timezone and invalid metadata cannot crash the date label',()=>{
 expect(formatShortDate('2030-07-05T23:30:00Z','UTC')).toBe('5 July');
 expect(formatShortDate('invalid')).toBe('Date unavailable');
});
