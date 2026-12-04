import {withQuerySignal} from '@/lib/network/requests';
// Database access for tournaments (`events`, read-only for the app) and the
// user's plans for them (`user_events`, owned by the user under RLS).
//
// `user_events` requires at least one of `saved` / `going` to be true, so a
// plan with both false is stored as no row at all.

import { supabase } from '@/lib/supabase/client';
import { apiRequest, ApiError } from '@/lib/api/client';
import { getNextClubEvent, getUpcomingClubEvents } from '@/features/club/clubRepository';
import { getCurrentUserId } from '@/lib/supabase/currentUserId';
import { toDataAccessError } from '@/lib/supabase/dataErrors';
import type { TableRow } from '@/lib/supabase/database.types';

import { classifyTimeControl, parseSections } from './formatTournament';
import { NO_PLAN, type Tournament, type TournamentPlan, type UpcomingTournament } from './tournamentTypes';
import {isUpcomingTournament} from './filterTournaments';

type EventRow = TableRow<'events'> & { club_name?: string | null; club_member?: boolean; club_can_rsvp?: boolean; club_can_manage?: boolean; personal_can_manage?:boolean };

export function toTournament(row: EventRow): Tournament {
  return {
    seriesId:row.series_id,occurrenceLocal:row.occurrence_local,skipped:row.occurrence_skipped,seriesSuspended:row.series_suspended,attendanceVersion:row.attendance_version,
    chessResultsUrl: row.chess_results_url ?? null,
    address: row.address ?? null,
    memberEntryFeePence: row.member_entry_fee_pence ?? null,
    personal:!!row.owner_id,
    canManage: row.personal_can_manage ?? row.club_can_manage ?? false,
    clubId: row.club_id,
    clubName: row.club_name,
    canRsvp: row.club_can_rsvp ?? row.club_member,
    clubVisibility: row.club_visibility,
    cancelled: row.club_status === 'cancelled',
    id: row.id,
    name: row.name,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    venue: row.venue,
    rounds: row.rounds,
    timeControl: row.time_control,
    type: row.event_types.length === 1 ? row.event_types[0] : classifyTimeControl(row.time_control),
    types: row.event_types.length ? row.event_types : [classifyTimeControl(row.time_control)].filter((type) => type !== null),
    description: row.description,
    imageUrl: row.image_url,
    allDay: row.all_day,
    timezone: row.timezone,
    latitude: row.latitude,
    longitude: row.longitude,
    ratingStatus: row.rating_status,
    ratingSystems: row.rating_systems,
    entryFeePence: row.entry_fee_pence,
    entriesCloseOn: row.entries_close_on,
    organiser: row.organiser,
    entryUrl: row.entry_url,
    sourceUrl: row.source_url,
    sections: parseSections(row.sections),
  };
}

/** Independent sources keep private plans usable during a club-service outage. */
export async function listMyClubTournaments(signal?:AbortSignal):Promise<UpcomingTournament[]> {
  const clubs=await getUpcomingClubEvents(signal);
  return clubs.map(club=>({tournament:toTournament(club.event),plan:NO_PLAN,clubName:club.clubName}));
}
export async function listMyPlannedTournaments(signal?:AbortSignal):Promise<UpcomingTournament[]> {
  const plans=await listMyPlans(signal);
  const ids = [...plans.keys()];
  const planned: EventRow[] = [];
  const now = new Date().toISOString();
  for (let offset = 0; offset < ids.length; offset += 100) {
    const { data, error } = await withQuerySignal(supabase.from('events').select('*').in('id', ids.slice(offset, offset + 100))
      .or(`ends_at.gt.${now},and(ends_at.is.null,starts_at.gte.${new Date(Date.parse(now)-86400000).toISOString().slice(0,10)}T00:00:00Z)`)
      .neq('club_status', 'cancelled').order('starts_at').order('id'),signal);
    if (error) throw toDataAccessError(error, 'Couldn’t load your upcoming events.');
    planned.push(...data);
  }
  const declined = new Set<string>();
  const clubEventIds = planned.filter(event => event.club_id).map(event => event.id);
  if (clubEventIds.length) {
    const userId = await getCurrentUserId(signal);
    for (let offset = 0; offset < clubEventIds.length; offset += 100) {
      const { data, error } = await withQuerySignal(supabase.from('club_event_rsvps').select('event_id').eq('profile_id', userId)
        .eq('response', 'declined').in('event_id', clubEventIds.slice(offset, offset + 100)),signal);
      if (error) throw toDataAccessError(error, 'Couldn’t load your attendance responses.');
      data.forEach(response => declined.add(response.event_id));
    }
  }
  return planned.filter(event=>!declined.has(event.id)).map(event=>({tournament:toTournament(event),plan:plans.get(event.id)!}));
}
export function mergeUpcomingTournaments(...sources:UpcomingTournament[][]):UpcomingTournament[] {
  const merged=new Map<string,UpcomingTournament>();
  for(const item of sources.flat()){
    const previous=merged.get(item.tournament.id);
    merged.set(item.tournament.id,{...item,clubName:item.clubName ?? previous?.clubName,
      plan:{saved:item.plan.saved || previous?.plan.saved || false,going:item.plan.going || previous?.plan.going || false}});
  }
  return [...merged.values()].filter(({tournament:t})=>!t.cancelled && !t.skipped && !t.seriesSuspended && isUpcomingTournament(t))
    .sort((a,b)=>Date.parse(a.tournament.startsAt)-Date.parse(b.tournament.startsAt));
}
/** Compatibility for callers that require the entire schedule together. */
export async function listMyUpcomingTournaments(signal?:AbortSignal):Promise<UpcomingTournament[]> {
  return mergeUpcomingTournaments(...await Promise.all([listMyClubTournaments(signal),listMyPlannedTournaments(signal)]));
}

/** Upcoming events, soonest first. */
export async function listUpcomingTournaments(signal?:AbortSignal): Promise<Tournament[]> {
  const { events } = await apiRequest<{ events: EventRow[] }>('/events',{signal});
  return events.map(toTournament);
}

export async function getTournament(eventId: string,signal?:AbortSignal): Promise<Tournament | null> {
  try {
    return toTournament(await apiRequest<EventRow>(`/events/${encodeURIComponent(eventId)}`,{signal}));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** The user's plans, keyed by event id. */
export async function listMyPlans(signal?:AbortSignal): Promise<Map<string, TournamentPlan>> {
  const userId = await getCurrentUserId(signal);
  const plans = new Map<string, TournamentPlan>();
  for (let offset = 0;; offset += 500) {
    const { data, error } = await withQuerySignal(supabase.from('user_events').select('event_id, saved, going').eq('profile_id', userId)
      .order('event_id').range(offset, offset + 499),signal);
    if (error) throw toDataAccessError(error, 'We couldn’t load your saved events.');
    data.forEach(row => plans.set(row.event_id, { saved: row.saved, going: row.going }));
    if (data.length < 500) return plans;
  }
}

export async function getMyPlan(eventId: string,signal?:AbortSignal): Promise<TournamentPlan> {
  const userId = await getCurrentUserId(signal);
  const { data, error } = await withQuerySignal(supabase
    .from('user_events')
    .select('saved, going')
    .eq('profile_id', userId)
    .eq('event_id', eventId)
    .maybeSingle(),signal);
  if (error) throw toDataAccessError(error, 'We couldn’t load your plans for this event.');
  return data ?? NO_PLAN;
}

export async function setMyPlan(eventId: string, plan: TournamentPlan,attendanceVersion=1): Promise<void> {
  const {error}=await supabase.rpc('set_event_plan',{p_event:eventId,p_saved:plan.saved,p_going:plan.going,p_version:attendanceVersion});
  if(error)throw toDataAccessError(error,error.message || 'We couldn’t update this event.');
}

/** The soonest upcoming event the user is going to, or else has saved. */
export async function getMyNextTournament(signal?:AbortSignal): Promise<{ tournament: Tournament; plan: TournamentPlan; clubName?: string } | null> {
  const nextClub = await getNextClubEvent(signal);
  const clubNext = nextClub ? { tournament: toTournament(nextClub.event), plan: NO_PLAN, clubName: nextClub.clubName } : null;
  const plans = await listMyPlans(signal);
  if (plans.size === 0) return clubNext;
  let tournaments: Tournament[];
  try { tournaments = await listUpcomingTournaments(signal); }
  catch (error) { if (clubNext) return clubNext; throw error; }
  const declined = new Set<string>();
  if (tournaments.some(tournament => tournament.clubId && plans.has(tournament.id))) {
    const userId = await getCurrentUserId(signal);
    const { data, error } = await withQuerySignal(supabase.from('club_event_rsvps').select('event_id').eq('profile_id', userId).eq('response', 'declined'),signal);
    if (error) throw toDataAccessError(error, 'Couldn’t load your attendance responses.');
    for (const response of data) declined.add(response.event_id);
  }
  const upcoming = tournaments
    .flatMap((tournament) => {
      const plan = plans.get(tournament.id);
      return !tournament.cancelled && isUpcomingTournament(tournament) && !declined.has(tournament.id) && (plan?.saved || plan?.going) ? [{ tournament, plan }] : [];
    })
    .sort((a, b) => Number(b.plan.going) - Number(a.plan.going) || a.tournament.startsAt.localeCompare(b.tournament.startsAt));
  const personal = upcoming[0] ?? null;
  return clubNext && (!personal || clubNext.tournament.startsAt <= personal.tournament.startsAt) ? clubNext : personal;
}
