import { filterRatingHistory, formatRatingDate, ratingChartCoordinates } from './ratingHistory';
import type { RatingHistoryPoint } from './ecfTypes';

const point = (effectiveDate: string, rating = 1800): RatingHistoryPoint => ({ effectiveDate, rating, originalRating: rating, category: null });
const NOW = new Date('2026-10-31T23:59:00Z');
const history = [point('2026-10-01'), point('2025-10-01'), point('2026-04-01'), point('2025-11-01'), point('2026-05-01'), point('2026-07-01'), point('2026-08-01')];

describe('rating history ranges', () => {
  it('filters the last 3, 6 and 12 calendar months including the current month', () => {
    expect(filterRatingHistory(history, '3M', NOW).map(item => item.effectiveDate)).toEqual(['2026-08-01', '2026-10-01']);
    expect(filterRatingHistory(history, '6M', NOW).map(item => item.effectiveDate)).toEqual(['2026-05-01', '2026-07-01', '2026-08-01', '2026-10-01']);
    expect(filterRatingHistory(history, '1Y', NOW).map(item => item.effectiveDate)).toEqual(['2025-11-01', '2026-04-01', '2026-05-01', '2026-07-01', '2026-08-01', '2026-10-01']);
  });

  it('sorts All chronologically without mutating the stored history', () => {
    const before = [...history];
    expect(filterRatingHistory(history, 'All', NOW)[0].effectiveDate).toBe('2025-10-01');
    expect(history).toEqual(before);
  });

  it('handles year boundaries and empty or stale history', () => {
    expect(filterRatingHistory([point('2025-10-01'), point('2025-11-01'), point('2026-01-01')], '3M', new Date('2026-01-31')))
      .toEqual([point('2025-11-01'), point('2026-01-01')]);
    expect(filterRatingHistory([], 'All', NOW)).toEqual([]);
    expect(filterRatingHistory([point('2020-07-01')], '1Y', NOW)).toEqual([]);
    expect(formatRatingDate('2026-10-01')).toBe('Oct 2026');
  });
});

describe('rating chart coordinates', () => {
  it('uses elapsed dates rather than equally spacing observations with missing months', () => {
    const coordinates = ratingChartCoordinates([point('2026-01-01'), point('2026-01-02', 1820), point('2026-01-11', 1840)], 200, 100);
    expect(coordinates.map(item => item.x)).toEqual([0, 20, 200]);
    expect(coordinates.map(item => item.y)).toEqual([94, 50, 6]);
  });

  it('safely handles empty, single and flat histories', () => {
    expect(ratingChartCoordinates([], 200, 100)).toEqual([]);
    expect(ratingChartCoordinates([point('2026-10-01')], 200, 100)).toEqual([{ x: 100, y: 50 }]);
    expect(ratingChartCoordinates([point('2026-09-01'), point('2026-10-01')], 200, 100)).toEqual([{ x: 0, y: 50 }, { x: 200, y: 50 }]);
  });
});
