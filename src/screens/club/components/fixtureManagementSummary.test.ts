import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {calculateFixtureReadiness} from '@/features/club/fixtureWorkflow';
import {fixtureTeamStatus,groupManagementFixtures} from './fixtureManagementSummary';
const fixture=(id:string,patch:Partial<LeagueFixture>={})=>({id,starts_at:'2030-07-01T18:30:00Z',fixture_date:'2030-07-01',status:'scheduled',teamSummary:{selected:0,awaiting:0,confirmed:0,declined:0},...patch} as LeagueFixture);
test('upcoming is chronological and excludes cancellations/drafts; history preserves them separately',()=>{
  const now=Date.parse('2030-06-30T12:00:00Z');
  const rows=[fixture('later',{starts_at:'2030-07-02T18:30:00Z'}),fixture('past',{starts_at:'2030-06-01T18:30:00Z'}),fixture('next'),fixture('completed',{status:'completed'}),fixture('cancelled',{status:'cancelled'}),fixture('draft',{workflow_stage:'draft'}),fixture('running',{starts_at:'2030-06-30T11:30:00Z'}),fixture('unknown-time',{starts_at:null,fixture_date:'2030-07-04'})];
  const groups=groupManagementFixtures(rows,now);
  expect(groups.upcoming.map(f=>f.id)).toEqual(['running','next','later','unknown-time']);
  expect(groups.past.map(f=>f.id)).toEqual(['completed','past']);
  expect(groups.cancelled.map(f=>f.id)).toEqual(['cancelled']);expect(groups.drafts.map(f=>f.id)).toEqual(['draft']);
});
test('an unfinished fixture moves to history when its saved duration elapses, without a status update',()=>{
 const row=fixture('live',{starts_at:'2026-10-25T00:30:00Z',duration_minutes:120});
 expect(groupManagementFixtures([row],Date.parse('2026-10-25T02:29:59Z')).upcoming).toEqual([row]);
 expect(groupManagementFixtures([row],Date.parse('2026-10-25T02:30:00Z')).past).toEqual([row]);
 expect(groupManagementFixtures([{...row,workflow_stage:'draft'}],Date.parse('2026-10-25T02:30:00Z')).drafts).toEqual([]);
});
test('labels use canonical readiness and never infer completion from only a selected-player count',()=>{
  expect(fixtureTeamStatus(fixture('empty'))).toBe('Incomplete');
  expect(fixtureTeamStatus(fixture('unproven',{teamSummary:{selected:4,awaiting:0,confirmed:4,declined:0}}))).toBe('Incomplete');
  const readiness=calculateFixtureReadiness({status:'scheduled',expected_boards:2},[1,2].map(board=>({board,response:'confirmed',confirmation_requested_at:'2030-01-01T00:00:00Z'})));
  expect(fixtureTeamStatus(fixture('complete',{readiness}))).toBe('Complete');
  expect(fixtureTeamStatus(fixture('cancelled',{status:'cancelled',readiness}))).toBe('Cancelled');
  expect(fixtureTeamStatus(fixture('completed',{status:'completed'}))).toBe('Completed');
});
