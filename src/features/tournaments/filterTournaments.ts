import type { Tournament, TournamentPlan } from './tournamentTypes';
import {isUpcomingOrLive} from '@/utils/activityTime';

export const TOURNAMENT_QUICK_FILTERS = ['All', 'Saved', 'Standard', 'Rapid', 'Blitz', '£35 and below'] as const;

export type TournamentQuickFilter = (typeof TOURNAMENT_QUICK_FILTERS)[number];

export type TournamentDateFilter = { id: string; label: string; from: string; to: string | null };

const calendarDate = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-GB', {timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
  const part = (name:string) => parts.find(p=>p.type===name)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
};

export function getTournamentDateFilters(now = new Date()): TournamentDateFilter[] {
  const today = calendarDate(now);
  const current = new Date(`${today}T12:00:00Z`);
  const sunday = new Date(current);
  sunday.setUTCDate(sunday.getUTCDate() + (7 - sunday.getUTCDay()) % 7);
  const filters: TournamentDateFilter[] = [
    { id: 'upcoming', label: 'All upcoming', from: today, to: null },
    { id: 'week', label: 'This week', from: today, to: sunday.toISOString().slice(0, 10) },
  ];
  for (let offset = 0; offset <= 1; offset += 1) {
    const start = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + offset, 1, 12));
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0, 12));
    const month = start.toISOString().slice(0, 7);
    filters.push({
      id: month,
      label: offset === 0 ? 'This month' : offset === 1 ? 'Next month' : new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'Europe/London' }).format(start),
      from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10),
    });
  }
  return filters;
}

export function isUpcomingTournament(tournament: Tournament, now = new Date()): boolean {
  return isUpcomingOrLive(tournament,now.getTime());
}

function localDay(timestamp: string, timeZone: string): number {
  let parts: Intl.DateTimeFormatPart[];
  try { parts = new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(timestamp)); }
  catch { parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(timestamp)); }
  const part = (name: string) => Number(parts.find(item => item.type === name)?.value);
  return Date.UTC(part('year'), part('month') - 1, part('day'));
}

/** Filters loaded events on the device; `plans` are the user's saved / going marks. */
export function filterTournaments(
  tournaments: Tournament[],
  plans: Map<string, TournamentPlan>,
  quickFilter: TournamentQuickFilter,
  query: string,
  dateFilter?: TournamentDateFilter,
  now = new Date(),
  myEventsOnly = false,
): Tournament[] {
  const normalisedQuery = query.trim().toLowerCase();

  return tournaments.filter((tournament) => {
    if (myEventsOnly && !tournament.personal) return false;
    if (tournament.cancelled || tournament.skipped || tournament.seriesSuspended || !isUpcomingTournament(tournament, now)) return false;
    if (dateFilter) {
      const startsOn = localDay(tournament.startsAt, tournament.timezone || 'Europe/London');
      const end=Date.parse(tournament.endsAt ?? '');
      const endsOn=Number.isFinite(end) && end>Date.parse(tournament.startsAt)
        ? localDay(new Date(end-1).toISOString(),tournament.timezone || 'Europe/London'):startsOn;
      if (endsOn < Date.parse(`${dateFilter.from}T00:00:00Z`) || (dateFilter.to && startsOn > Date.parse(`${dateFilter.to}T00:00:00Z`))) return false;
    }
    switch (quickFilter) {
      case 'Saved': {
        const plan = plans.get(tournament.id);
        if (!plan?.saved && !plan?.going) return false;
        break;
      }
      case 'Standard':
      case 'Rapid':
      case 'Blitz':
        if (!(tournament.types ?? (tournament.type ? [tournament.type] : [])).includes(quickFilter)) return false;
        break;
      case '£35 and below':
        if (tournament.entryFeePence === null || tournament.entryFeePence > 3500) return false;
        break;
      case 'All':
        break;
    }
    if (!normalisedQuery) return true;
    return [tournament.name, tournament.venue, tournament.address, tournament.organiser].filter(Boolean).join(' ').toLowerCase().includes(normalisedQuery);
  }).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}
