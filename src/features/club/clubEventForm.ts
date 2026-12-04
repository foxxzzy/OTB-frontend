import type { ClubEventInput } from './clubApiTypes';
import type { Tournament } from '../tournaments/tournamentTypes';
import { parseSections } from '../tournaments/formatTournament';
import type { Json } from '@/lib/supabase/database.types';

export function parseTimeControlInputs(minutes: string, bonus: string): string {
  if (!/^\d{1,3}$/.test(minutes.trim()) || (bonus.trim() && !/^\d{1,3}$/.test(bonus.trim()))) throw new Error('Enter whole minutes and bonus seconds.');
  const base = Number(minutes); const increment = Number(bonus || '0');
  if (base > 600 || increment > 600 || base + increment === 0) throw new Error('Use 0–600 minutes and seconds, with some playing time.');
  return `${base}+${increment}`;
}

export type RatingSectionDraft = { name: string; rules: Array<{ system: 'ECF' | 'FIDE'; min: string; max: string }> };
export function ratingSectionDrafts(sections: Json | undefined): RatingSectionDraft[] {
  return parseSections(sections ?? []).map(section => ({ name: section.name, rules: section.rules.map(rule => ({
    system: rule.system, min: rule.min?.toString() ?? '', max: rule.max?.toString() ?? '',
  })) }));
}
export function parseRatingSections(drafts: RatingSectionDraft[]): Json {
  const bound = (text: string): number | null => {
    if (!text.trim()) return null;
    if (!/^\d{1,4}$/.test(text.trim()) || Number(text) > 4000) throw new Error('Rating limits must be whole numbers from 0 to 4000.');
    return Number(text);
  };
  return drafts.flatMap(section => {
    const rules = section.rules.flatMap(rule => {
      const min = bound(rule.min); const max = bound(rule.max);
      if (min === null && max === null) return [];
      if (min !== null && max !== null && min > max) throw new Error('Minimum rating must not exceed the maximum.');
      return [{ system: rule.system, min, max }];
    });
    return rules.length ? [{ name: section.name, rules }] : [];
  });
}

/** Blank means unknown. Prices are stored as integer pence, never floats. */
export function parseEventPrice(value: string): number | null {
  const text = value.trim().replace(/^£\s*/, '');
  if (!text) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) throw new Error('Enter a price in pounds with up to two decimal places, or 0 for free.');
  const [pounds, fraction = ''] = text.split('.');
  const pence = Number(pounds) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(pence) || pence > 2_147_483_647) throw new Error('That price is too large.');
  return pence;
}

export function eventPriceInput(value: number | null | undefined): string {
  return value == null ? '' : (value / 100).toFixed(2);
}

export function tournamentToClubEvent(tournament: Tournament): ClubEventInput {
  return { name: tournament.name, starts_at: tournament.startsAt, ends_at: tournament.endsAt,
    description: tournament.description ?? null, venue: tournament.venue, address: tournament.address ?? null,
    club_visibility: tournament.clubVisibility ?? 'members', entry_fee_pence: tournament.entryFeePence,
    member_entry_fee_pence: tournament.memberEntryFeePence ?? null, chess_results_url: tournament.chessResultsUrl ?? null,
    time_control: tournament.timeControl, rating_status: tournament.ratingStatus ?? (tournament.ratingSystems.length ? 'rated' : 'unknown'),
    rating_systems: tournament.ratingSystems, sections: tournament.sections.map(section => ({ name: section.name, rules: section.rules.map(rule => ({ ...rule })) })) };
}
