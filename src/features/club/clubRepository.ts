import {shareCards} from '@/features/sharing/validation';
import {withQuerySignal} from '@/lib/network/requests';
import { apiRequest } from '@/lib/api/client';
import { supabase } from '@/lib/supabase/client';
import { DataAccessError, toDataAccessError } from '@/lib/supabase/dataErrors';
import { getCurrentUserId } from '@/lib/supabase/currentUserId';
import type { PostgrestError } from '@supabase/supabase-js';
import type { ClubSummary, ClubOverview, ClubMemberDirectory, ClubMemberManagement, NextClubEvent, ClubEventAttendance, ClubEventInput, ClubAffiliation, ClubExpiringMemberships } from './clubApiTypes';
import { normalizeChessResultsUrl } from '@/features/tournaments/chessResults';

export const listClubs = (signal?:AbortSignal) => apiRequest<ClubSummary[]>('/clubs',{signal});
export const getClub = async(id:string,signal?:AbortSignal)=>{const data=await apiRequest<ClubOverview>(`/clubs/${encodeURIComponent(id)}`,{signal});shareCards(data.games);return data;};
export const getClubMembers=(id:string,signal?:AbortSignal)=>apiRequest<ClubMemberDirectory>(`/clubs/${encodeURIComponent(id)}/members`,{signal});
export const getClubMemberManagement=(id:string,signal?:AbortSignal)=>apiRequest<ClubMemberManagement>(`/clubs/${encodeURIComponent(id)}/member-management`,{signal});
/** Used only by administrative workspaces; the server independently checks authority. */
export async function getClubForManagement(id:string,signal?:AbortSignal):Promise<ClubOverview>{
  const [overview,membership]=await Promise.all([getClub(id,signal),getClubMemberManagement(id,signal)]);
  return {...overview,club:membership.club,members:membership.members};
}
export const listClubShares = async(id:string,page=0,signal?:AbortSignal)=>{const data=await apiRequest<import('@/features/sharing/types').SharePage>(`/clubs/${encodeURIComponent(id)}/shares?page=${page}`,{signal});return {items:shareCards(data.items),hasMore:data.hasMore===true};};
export const getNextClubEvent = (signal?:AbortSignal) => apiRequest<NextClubEvent | null>('/clubs/next-event',{signal});
export const getUpcomingClubEvents = (signal?:AbortSignal) => apiRequest<NextClubEvent[]>('/clubs/upcoming-events',{signal});
export const getExpiringClubMemberships = (clubId: string, window:'urgent'|'three-months'='three-months', signal?:AbortSignal) => apiRequest<ClubExpiringMemberships>(`/clubs/${encodeURIComponent(clubId)}/memberships/expiring?window=${window}`,{signal});
export const getClubEventAttendance = (clubId: string, eventId: string, signal?:AbortSignal) => apiRequest<ClubEventAttendance>(`/clubs/${encodeURIComponent(clubId)}/events/${encodeURIComponent(eventId)}/attendance`,{signal});
export const refreshClubAffiliation = (clubId: string, profileId: string) => apiRequest<ClubAffiliation>(`/clubs/${encodeURIComponent(clubId)}/requests/${encodeURIComponent(profileId)}/affiliation`, { method: 'POST' });
function clubWriteError(error: PostgrestError, fallback: string) {
  if (['PGRST202', 'PGRST204', 'PGRST205', '42703', '42883', '42P01'].includes(error.code)) {
    return new DataAccessError('Club updates need the latest database migration. Run docs/sql/club-management.sql in Supabase.', { cause: error });
  }
  if (error.code === '42501') return new DataAccessError('Only approved club owners and admins can make this change.', { cause: error });
  if (error.code === 'P0002') return new DataAccessError('This club or event no longer exists.', { cause: error });
  if (error.code === '22023') return new DataAccessError(error.message, { cause: error });
  return toDataAccessError(error, fallback);
}
export async function getClubRsvp(eventId: string,signal?:AbortSignal) {
  const userId = await getCurrentUserId(signal);
  const { data, error } = await withQuerySignal(supabase.from('club_event_rsvps').select('response').eq('event_id', eventId).eq('profile_id', userId).maybeSingle(),signal);
  if (error) throw toDataAccessError(error, 'Couldn’t load your attendance response.');
  return data?.response === 'declined' ? null : data?.response ?? null;
}
export async function setClubRsvp(eventId: string, response: 'going' | 'maybe' | null,attendanceVersion=1) {
  const {error}=await supabase.rpc('set_club_event_rsvp',{p_event:eventId,p_response:response,p_version:attendanceVersion});
  if(error)throw toDataAccessError(error,error.message || 'Couldn’t update attendance.');
}

export async function createClub(name: string, description: string, ecfCode: string) {
  const { data, error } = await supabase.rpc('create_club', { p_name: name, p_description: description, p_ecf_code: ecfCode || null });
  if (error?.code === '23505') throw new DataAccessError('This ECF club code is already linked. Request to join the existing club.', { cause: error });
  if (error) throw toDataAccessError(error, 'Couldn’t create the club.');
  return data;
}
export async function manageMember(clubId: string, action: 'request' | 'approve' | 'reject' | 'leave' | 'remove' | 'promote' | 'demote' | 'transfer', profileId?: string) {
  const { error } = await supabase.rpc('manage_club_member', { p_club_id: clubId, p_action: action, ...(profileId ? { p_profile_id: profileId } : {}) });
  if (error?.code === 'PT422' || error?.code === '22023') throw new DataAccessError(error.message, { cause: error });
  if (error) throw toDataAccessError(error, 'Couldn’t update club membership. Check your permissions.');
}
export async function deleteClub(clubId: string, confirmation: string) {
  const { error } = await supabase.rpc('delete_club', { p_club_id: clubId, p_confirmation: confirmation });
  if (error) throw toDataAccessError(error, 'Couldn’t delete the club. Only the current owner can delete it.');
}
export async function saveClubEvent(clubId: string, input: ClubEventInput, id?: string) {
  if(input.repeatWeekly && !id){
    const result=await supabase.rpc('create_club_event_series',{p_club_id:clubId,p_details:{...input,chess_results_url:normalizeChessResultsUrl(input.chess_results_url ?? '')},p_ends_on:input.repeatUntil ?? null});
    if(result.error)throw clubWriteError(result.error,'Couldn’t create the weekly events.');
    return result.data;
  }
  const result = await supabase.rpc('save_club_event', { p_club_id: clubId,
    p_details: { ...input, chess_results_url: normalizeChessResultsUrl(input.chess_results_url ?? '') }, ...(id ? { p_event_id: id } : {}) });
  if (result.error) throw clubWriteError(result.error, 'Couldn’t save the club event. Please try again.');
  return result.data;
}
export async function deleteClubEvent(clubId: string, eventId: string) {
  const { error } = await supabase.rpc('delete_club_event', { p_club_id: clubId, p_event_id: eventId });
  if (error) throw clubWriteError(error, 'Couldn’t delete the event. Please try again.');
}
export async function updateClubDetails(clubId: string, name: string, description: string, ecfCode: string) {
  const { error } = await supabase.rpc('update_club_details', { p_club_id: clubId, p_name: name.trim(), p_description: description.trim(), p_ecf_code: ecfCode.trim().toUpperCase() || null });
  if (error?.code === '23505') throw new DataAccessError('This ECF club code is already linked to another club.', { cause: error });
  if (error) throw clubWriteError(error, 'Couldn’t update the club details. Please try again.');
}
export async function cancelClubEvent(clubId: string, id: string) {
  const { error } = await supabase.rpc('cancel_club_event', { p_club_id: clubId, p_event_id: id });
  if (error) throw clubWriteError(error, 'Couldn’t cancel the event.');
}
export async function restoreClubEvent(clubId:string,id:string) {
  const {error}=await supabase.rpc('restore_club_event',{p_club_id:clubId,p_event_id:id});
  if(error)throw clubWriteError(error,'Couldn’t restore the event.');
}

export async function getClubEventSeries(seriesId:string,signal?:AbortSignal) {
 const [series,exceptions]=await Promise.all([withQuerySignal(supabase.from('club_event_series').select('*').eq('id',seriesId).single(),signal),withQuerySignal(supabase.from('club_event_exceptions').select('*').eq('series_id',seriesId).eq('skipped',true).order('original_local'),signal)]);
 if(series.error || exceptions.error)throw toDataAccessError(series.error ?? exceptions.error!,'Couldn’t load this recurring series.');
 return {series:series.data,exceptions:exceptions.data};
}
export type OccurrencePreview={originalLocal:string;eventId:string|null;goingCount:number;skipped:boolean};
export async function previewClubOccurrence(seriesId:string,date:string,signal?:AbortSignal):Promise<OccurrencePreview> {
 const {data,error}=await withQuerySignal(supabase.rpc('preview_club_occurrence',{p_series:seriesId,p_date:date}),signal);
 if(error)throw clubWriteError(error,'Couldn’t check this date.');
 return data as unknown as OccurrencePreview;
}
export async function skipClubOccurrence(seriesId:string,local:string,skip:boolean,expectedGoing:number) {
 const {data,error}=await supabase.rpc('set_club_occurrence_skipped',{p_series:seriesId,p_local:local,p_skip:skip,p_expected_going:expectedGoing});
 if(error)throw clubWriteError(error,error.message || 'Couldn’t update this date.');
 return data;
}
export async function manageClubEventSeries(seriesId:string,action:'pause'|'resume'|'end',until:string|null=null) {
 const {error}=await supabase.rpc('manage_club_event_series',{p_series:seriesId,p_action:action,p_until:until});
 if(error)throw clubWriteError(error,error.message || 'Couldn’t update the series.');
}
