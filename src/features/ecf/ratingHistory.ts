import type { RatingHistoryPoint } from './ecfTypes';

export type RatingRange = '3M' | '6M' | '1Y' | 'All';

export function filterRatingHistory(history: RatingHistoryPoint[], range: RatingRange, now = new Date()): RatingHistoryPoint[] {
  const sorted = [...history].sort((left, right) => left.effectiveDate.localeCompare(right.effectiveDate));
  if (range === 'All') return sorted;
  const months = range === '3M' ? 3 : range === '6M' ? 6 : 12;
  const cutoff = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months + 1, 1)).toISOString().slice(0, 10);
  return sorted.filter(point => point.effectiveDate >= cutoff);
}

export function formatRatingDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function ratingChartCoordinates(points: RatingHistoryPoint[], width: number, height: number, padding = 6) {
  if (points.length === 0) return [];
  const ratings = points.map(point => point.rating);
  const low = Math.min(...ratings);
  const high = Math.max(...ratings);
  const start = Date.parse(points[0].effectiveDate);
  const end = Date.parse(points[points.length - 1].effectiveDate);
  return points.map(point => ({
    x: start === end ? width / 2 : ((Date.parse(point.effectiveDate) - start) / (end - start)) * width,
    y: low === high ? height / 2 : height - padding - ((point.rating - low) / (high - low)) * (height - padding * 2),
  }));
}
