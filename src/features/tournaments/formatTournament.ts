import type { Json } from '@/lib/supabase/database.types';

import type { SectionRule, Tournament, TournamentSection, TournamentType } from './tournamentTypes';

/** Calendar card fields in the event's own timezone, including BST boundaries. */
export function formatEventBadge(startsAt: string, timeZone = 'Europe/London') {
  let formatter: Intl.DateTimeFormat;
  try { formatter = new Intl.DateTimeFormat('en-GB', { timeZone, month: 'short', day: 'numeric', weekday: 'short' }); }
  catch { formatter = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', month: 'short', day: 'numeric', weekday: 'short' }); }
  const parts = formatter.formatToParts(new Date(startsAt));
  const part = (name: string) => parts.find(item => item.type === name)?.value ?? '';
  return { month: part('month').toUpperCase(), day: part('day'), weekday: part('weekday').toUpperCase() };
}

/**
 * Standard / rapid / blitz from a "minutes+seconds" time control, using the
 * FIDE rule: base time plus 60 moves of increment. Null if unreadable.
 */
export function classifyTimeControl(timeControl: string | null): TournamentType | null {
  const match = timeControl?.trim().match(/^(\d+)(?:\s*\+\s*(\d+))?$/);
  if (!match) return null;
  const minutes = Number(match[1]) + Number(match[2] ?? 0);
  if (minutes >= 60) return 'Standard';
  if (minutes > 10) return 'Rapid';
  return 'Blitz';
}

export function formatEntryFee(entryFeePence: number | null): string | null {
  if (entryFeePence === null) return null;
  if (entryFeePence === 0) return 'Free';
  return entryFeePence % 100 === 0 ? `£${entryFeePence / 100}` : `£${(entryFeePence / 100).toFixed(2)}`;
}

const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
const SHORT_DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'Europe/London' });
const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'Europe/London' });

/** "Sunday 11 October", or "Sat 10 – Sunday 11 October" for multi-day events. */
export function formatEventDates(startsAt: string, endsAt: string | null, timeZone = 'Europe/London'): string {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone });
  const day = timeZone === 'Europe/London' ? DAY : new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone });
  const shortDay = timeZone === 'Europe/London' ? SHORT_DAY : new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', timeZone });
  if (!endsAt || date.format(new Date(endsAt)) === date.format(new Date(startsAt))) return day.format(new Date(startsAt));
  return `${shortDay.format(new Date(startsAt))} – ${day.format(new Date(endsAt))}`;
}

/** Start time in UK time, e.g. "10:00". */
export function formatStartTime(startsAt: string, timeZone = 'Europe/London'): string {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }).format(new Date(startsAt));
}

export function formatEventTimeControl(tournament: Tournament): string {
  const types = tournament.types ?? (tournament.type ? [tournament.type] : []);
  return [...types, tournament.timeControl].filter(Boolean).join(' · ');
}

export function formatEventRating(tournament: Tournament): string {
  if (tournament.ratingSystems.length) return `${tournament.ratingSystems.join(' & ')} rated`;
  return tournament.ratingStatus === 'unrated' ? 'Unrated' : 'Rating not specified';
}

/** "11 October" from an ISO calendar date or event timestamp. */
export function formatShortDate(isoDate: string, timeZone = 'Europe/London'): string {
  // Calendar dates need a neutral time; timestamps already contain their time
  // and offset. Appending another time to an event's ends_at creates Invalid Date.
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? `${isoDate}T12:00:00Z` : isoDate);
  if (!Number.isFinite(date.getTime())) return 'Date unavailable';
  const formatter = timeZone === 'Europe/London' ? DATE
    : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone });
  return formatter.format(date);
}

/** "U2000: ECF up to 1999" style description of a section's rules. */
export function describeSection(section: TournamentSection): string {
  if (section.rules.length === 0) return 'Open to all';
  return section.rules
    .map(({ system, min, max }) => {
      if (min !== null && max !== null) return `${system} ${min}–${max}`;
      if (max !== null) return `${system} up to ${max}`;
      if (min !== null) return `${system} ${min} and above`;
      return system;
    })
    .join(', ');
}

/** Reads `events.sections`, ignoring entries that don't match the documented shape. */
export function parseSections(json: Json): TournamentSection[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry) || typeof entry.name !== 'string') return [];
    const rules = Array.isArray(entry.rules) ? entry.rules.flatMap(parseRule) : [];
    return [{ name: entry.name, rules }];
  });
}

function parseRule(json: Json): SectionRule[] {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return [];
  if (json.system !== 'ECF' && json.system !== 'FIDE') return [];
  const number = (value: Json | undefined) => (typeof value === 'number' ? value : null);
  return [{ system: json.system, min: number(json.min), max: number(json.max) }];
}

export function isRated(tournament: Pick<Tournament, 'ratingSystems'>): boolean {
  return tournament.ratingSystems.length > 0;
}
