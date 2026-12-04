import type { TableInsert, TableRow } from '../../lib/supabase/database.types.js';
import type { EcfMembership, EcfEventMembershipWarning } from '../ecf/membership/index.js';

export type ClubRole = 'owner' | 'admin' | 'member';
export type ClubStatus = 'pending' | 'approved' | 'rejected' | 'removed';
export type ClubSummary = TableRow<'clubs'> & { role: ClubRole | null; status: ClubStatus | null; memberCount: number };
export type ClubPlayerRatings = { standard: number | null; rapid: number | null; blitz: number | null };
export type ClubRsvp = 'going' | 'maybe';
export type ClubEventInput = Pick<TableInsert<'events'>,
  'name' | 'starts_at' | 'ends_at' | 'description' | 'venue' | 'address' | 'club_visibility' | 'entry_fee_pence' | 'member_entry_fee_pence' | 'chess_results_url'>
  & {repeatWeekly?:boolean;repeatUntil?:string|null}
  & Partial<Pick<TableInsert<'events'>, 'time_control' | 'rating_systems' | 'rating_status' | 'sections'>>;
export type ClubAffiliation = {
  status: 'affiliated' | 'not_affiliated' | 'unknown';
  clubs: Array<{ code: string; name: string }>;
  checkedAt: string | null;
  needsRefresh: boolean;
};
export type ClubMemberInfo = { id: string; name: string; role: ClubRole; status: ClubStatus; ratings?: ClubPlayerRatings;
  ecfCode?: string | null; affiliation?: ClubAffiliation; membership?: EcfMembership };
/** Ordinary directory entries contain no eligibility/correction/private profile data. */
export type ClubDirectoryMember = Pick<ClubMemberInfo,'id'|'name'|'role'|'status'|'ratings'|'ecfCode'>;
export type ClubMemberDirectory = {club:ClubSummary;members:ClubDirectoryMember[]};
export type ClubMemberManagement = {club:ClubSummary;members:ClubMemberInfo[]};
export type ClubExpiringMemberships = { members: ClubMemberInfo[]; unknownCount: number; asOf: string; beforeDate: string;
  unavailableMembers?:ClubMemberInfo[];staleCount?:number;refreshing?:boolean };
export type ClubEventAttendance = {
  goingCount: number;
  atRiskCount?:number; withdrawn?:Array<{id:string;name:string}>;
  canViewPlayers: boolean;
  canManage: boolean;
  players: Array<{ id: string; name: string; response: ClubRsvp; ratings: ClubPlayerRatings;
    mayWithdraw?:boolean; ecfCode?: string | null; membership?: EcfMembership; membershipWarning?: EcfEventMembershipWarning }>;
};
export type ClubGame = import('../sharing/types.js').ShareCard;
export type ClubOverview = { club: ClubSummary; members: ClubMemberInfo[]; events: TableRow<'events'>[]; games: ClubGame[];
  reports: Array<{ shareId: string; reporterName: string; reason: string; hidden: boolean }> };
export type NextClubEvent = { event: TableRow<'events'>; clubName: string };
