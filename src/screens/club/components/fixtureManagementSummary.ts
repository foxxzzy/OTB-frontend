import type { LeagueFixture } from '@/features/club/fixtureTypes';
import {isFixturePast} from '@/features/club/fixtureWorkflow';

export function groupManagementFixtures(fixtures: LeagueFixture[], now = Date.now()) {
  const isPast = (fixture: LeagueFixture) => isFixturePast(fixture,now);
  const time = (fixture: LeagueFixture) => Date.parse(fixture.starts_at ?? `${fixture.fixture_date}T12:00:00Z`);
  return {
    upcoming: fixtures.filter(f => f.status!=='cancelled' && f.workflow_stage!=='draft' && !isPast(f)).sort((a,b) => time(a)-time(b)),
    past: fixtures.filter(f=>f.status!=='cancelled' && isPast(f)).sort((a,b) => time(b)-time(a)),
    cancelled: fixtures.filter(f=>f.status==='cancelled').sort((a,b)=>time(b)-time(a)),
    drafts: fixtures.filter(f=>f.workflow_stage==='draft' && f.status!=='cancelled' && !isPast(f)).sort((a,b)=>time(a)-time(b)),
  };
}

export function fixtureTeamStatus(fixture: LeagueFixture): string {
  if (fixture.status === 'cancelled') return 'Cancelled';
  if (fixture.status === 'completed') return 'Completed';
  if (fixture.status === 'postponed') return 'Postponed';
  return fixture.readiness?.state==='complete'?'Complete':'Incomplete';
}
