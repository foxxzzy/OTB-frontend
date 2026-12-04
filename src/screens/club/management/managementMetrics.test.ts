import type { ClubOverview } from '@/features/club/clubApiTypes';
import type { FixtureList, LeagueFixture } from '@/features/club/fixtureTypes';
import { managementMetrics, expiringWithinThreeMonths } from './managementMetrics';

const member=(id:string,dueDate:string|null,status='approved')=>({id,name:id,status,role:'member',membership:{dueDate,category:'GOLD',checkedAt:'2026-10-30T12:00:00Z'}});
const fixture=(id:string,awaiting:number,patch:Partial<LeagueFixture>={})=>({id,canManage:true,starts_at:'2026-11-09T19:30:00Z',status:'scheduled',teamSummary:{awaiting,selected:awaiting+1,confirmed:1,declined:0},...patch} as LeagueFixture);
export const overview={club:{id:'club',name:'Real club',status:'approved',role:'owner'},members:[
  member('soon','2026-11-20'),member('within-three','2027-01-29'),member('boundary','2027-01-30'),member('expired','2026-10-29'),member('unknown',null),member('pending','2026-11-10','pending'),
],events:[],games:[],reports:[]} as unknown as ClubOverview;
export const fixtures={isAdmin:true,teams:[],fixtures:[fixture('one',2),fixture('two',3),fixture('past',9,{starts_at:'2026-10-01T19:30:00Z'}),fixture('cancelled',8,{status:'cancelled'}),fixture('other-team',7,{canManage:false})]} as FixtureList;

test('pending metric counts selected players, only for future scheduled fixtures the captain can manage',()=>{
  const result=managementMetrics(overview,fixtures,Date.parse('2026-10-30T12:00:00Z'));
  expect(result.upcoming.map(f=>f.id)).toEqual(['one','two']);
  expect(result.pendingPlayers).toBe(5);
  expect(result.pending).toHaveLength(2);
  expect(result.members).toHaveLength(5);
});
test('three-month renewal counts use known cached dates, exclude expired, unknown and nonmembers, and match the list filter',()=>{
  const result=managementMetrics(overview,fixtures,Date.parse('2026-10-30T12:00:00Z'));
  expect(result.expiring.map(m=>m.id)).toEqual(['soon','within-three']);
  expect(result.expiring).toEqual(expiringWithinThreeMonths(overview.members,'2026-10-30'));
  expect(result.unknownExpiry).toBe(1);
  expect(result.expired.map(m=>m.id)).toEqual(['expired']);
});
test('missing confirmation totals stay unknown instead of being shown as zero',()=>{
  expect(managementMetrics(overview,{...fixtures,fixtures:[fixture('missing',0,{teamSummary:undefined})]},Date.parse('2026-10-30T12:00:00Z')).pendingPlayers).toBeNull();
});
