import type { Rating } from './playerTypes';

/** "1842 ECF", or "Unrated" when there is no rating. */
export function formatRating(rating: Rating | null): string {
  return rating ? `${rating.value} ${rating.system}` : 'Unrated';
}

/** "1842", or "Unrated". Used where the system is implied by context. */
export function formatRatingValue(rating: Rating | null): string {
  return rating ? String(rating.value) : 'Unrated';
}
