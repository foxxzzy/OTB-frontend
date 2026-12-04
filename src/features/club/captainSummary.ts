import type {LeagueFixture} from './fixtureTypes';
import {captainFixtureStatus,isFixtureUpcomingOrLive} from './fixtureWorkflow';

/** Summarise every captained team; a distant actionable problem still takes priority. */
export function captainSummary(fixtures:LeagueFixture[],now=Date.now()) {
  const upcoming=[...new Map(fixtures.filter(f=>isFixtureUpcomingOrLive(f,now)).map(f=>[f.id,f])).values()];
  const unfinished=upcoming.filter(f=>f.readiness?.state!=='complete' && (f.captainStatus ?? captainFixtureStatus(f,now)).tone!=='ready');
  const attention=unfinished.filter(f=>(f.captainStatus ?? captainFixtureStatus(f,now)).tone==='action' || Date.parse(f.starts_at!)<=now+14*86400000);
  const tone=attention.length?'action':unfinished.length?'waiting':upcoming.length?'ready':'neutral';
  const message=attention.length?`${attention.length} fixture${attention.length===1?' needs':'s need'} attention`
    :unfinished.length?`${upcoming.length} upcoming fixtures · Some lineups are still being organised`
    :upcoming.length?'All upcoming lineups ready':'No upcoming fixtures';
  return {tone,message,upcoming,attention};
}
