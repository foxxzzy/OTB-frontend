import type { TableRow } from '../../lib/supabase/database.types.js';
import type { FixtureReadiness } from './fixtureWorkflow.js';
export type ClubTeam = TableRow<'club_teams'> & {
    canManage: boolean;
    canCaptain?: boolean;
    captains: string[];
    memberIds: string[];
};
export type FixtureAssignment = TableRow<'fixture_assignments'> & {
    name: string;
    mayWithdraw?:boolean; conditional?:boolean;
};
import type {SchedulingContext} from './schedulingTypes.js';
export type LeagueFixture = TableRow<'club_fixtures'> & {
    schedulingContext?:SchedulingContext;
    invitation?: TableRow<'fixture_invitations'> | null;
    readiness?: FixtureReadiness;
    availabilitySummary?: { invited: number; awaiting: number; conditional?:number; available: number; unavailable: number; selectedUnavailable?:number; replacementBoardsWaiting?:number[] };
    captainStatus?: import('./fixtureWorkflow.js').CaptainFixtureStatus;
    conflictedPlayerIds?: string[];
    availability?: TableRow<'fixture_availability'> | null;
    availableCount?: number;
    teamName: string;
    clubName: string;
    canManage: boolean;
    selection: FixtureAssignment | null;
    teamSummary?: { selected: number; awaiting: number; confirmed: number; declined: number };
};
export type FixtureList = {
    clubName?: string;
    fixtures: LeagueFixture[];
    teams: ClubTeam[];
    isAdmin: boolean;
};
export type FixtureDetail = {
    teams: ClubTeam[];
    invitations: FixtureInvitation[];
    activity: TableRow<'fixture_activity'>[];
    volunteers?: Array<Omit<TableRow<'fixture_availability'>,'conditional_from_kind'|'conditional_from_id'|'conditional_from_version'> & {name:string}>;
    fixture: LeagueFixture;
    assignments: FixtureAssignment[];
    members: Array<{
        id: string;
        name: string;
        conflict?: boolean;
    }>;
};
export type FixtureInvitation = TableRow<'fixture_invitations'> & { name: string; response: 'awaiting' | 'available' | 'conditional' | 'unavailable'; respondedAt: string | null };
export type TeamDirectory = { teams: ClubTeam[]; members: Array<{id:string;name:string}>; isAdmin:boolean; clubName:string };
export type CaptainOverview = { teams: Array<ClubTeam & {clubName:string}>; fixtures:LeagueFixture[] };
export type FixtureInput = Pick<TableRow<'club_fixtures'>, 'team_id' | 'opponent' | 'is_home' | 'starts_at' | 'timezone' | 'venue' | 'address' | 'competition' | 'division' | 'season' | 'notes' | 'expected_boards' | 'status' | 'result'> & {
    duration_minutes?: number;
    captain_only?: boolean;
    selection_mode?: 'selected'|'open';
    workflow_stage?: 'draft';
    updated_at?: string;
};
