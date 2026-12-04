import type {FixtureAssignment, FixtureDetail, LeagueFixture} from '@/features/club/fixtureTypes';

export function fixtureData(patch: Partial<LeagueFixture> = {}): LeagueFixture {
 return {id: 'fixture', club_id: 'club', team_id: 'team', teamName: 'Kingston A', opponent: 'Richmond A', clubName: 'Kingston', is_home: true, status: 'scheduled', workflow_stage: 'availability', selection_mode: 'selected', fixture_date: '2030-07-01', starts_at: '2030-07-01T18:30:00Z', timezone: 'Europe/London', duration_minutes: 240, venue: 'Kingston Club', address: '1 Test Street', latitude: null, longitude: null, competition: 'Test League', division: 'Division 1', season: '2030', notes: null, expected_boards: 4, result: null, source: 'manual', source_id: null, source_url: null, lms_mapping_id: null, created_at: '2029-01-01T00:00:00Z', updated_at: '2029-01-01T00:00:00Z', canManage: false, invitation: {fixture_id: 'fixture', club_id: 'club', profile_id: 'player', request_round: 1, requested_at: '2029-01-01T00:00:00Z', selection_status: 'pending', replacement_board: null}, availability: null, selection: null, ...patch};
}
export function fixtureAvailability(response: 'available'|'unavailable'|'conditional', updated_at = '2029-01-01T01:00:00Z', request_round = 1): NonNullable<LeagueFixture['availability']> {
 return {fixture_id: 'fixture', club_id: 'club', profile_id: 'player', response, updated_at, request_round, conditional_from_kind: null, conditional_from_id: null, conditional_from_version: null};
}
export function fixtureAssignment(patch: Partial<FixtureAssignment> = {}): FixtureAssignment {
 return {id: 'assignment', fixture_id: 'fixture', club_id: 'club', profile_id: 'player', name: 'Test Player', board: 2, colour: 'white', response: 'awaiting', confirmation_requested_at: null, manual_name: null, manual_ecf_code: null, manual_notes: null, confirmed_by: null, captain_confirmed_at: null, updated_at: '2029-01-01T00:00:00Z', ...patch};
}
export function fixtureDetail(fixture = fixtureData(), assignments: FixtureAssignment[] = []): FixtureDetail {
 return {fixture, assignments, members: [], teams: [], invitations: [], activity: []};
}
