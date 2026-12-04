import {Children,isValidElement,type ReactNode,type ReactElement} from 'react';
import {useFocusedData} from '@/hooks/useFocusedData';
import {ManagementHome} from './ManagementHome';
jest.mock('@/hooks/useCurrentTime',()=>({useCurrentTime:()=>Date.now()}));
import type {ClubOverview} from '@/features/club/clubApiTypes';
import type {FixtureList} from '@/features/club/fixtureTypes';
import {lightColors,darkColors} from '@/styles/colors';

const mockNavigate=jest.fn();
let mockColors=lightColors;
jest.mock('react',()=>({...jest.requireActual('react'),useCallback:(fn:unknown)=>fn}));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions',()=>({__esModule:true,default:()=>({width:390,height:844,scale:3,fontScale:1.4})}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate})}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:mockColors})}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/club/clubRepository',()=>({getClub:jest.fn(),getClubForManagement:jest.fn()}));
jest.mock('@/features/club/fixtureRepository',()=>({listFixtures:jest.fn()}));
jest.mock('./ClubManagementContext',()=>({useManagedClub:()=>({club:{id:'club'}})}));
jest.mock('./ManagementHeader',()=>({ManagementHeader:()=>null}));
type Props={children?:ReactNode;onPress?:()=>void;style?:unknown};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
function text(node:ReactNode):string{return Children.toArray(node).map(c=>typeof c==='string'||typeof c==='number'?String(c):isValidElement<Props>(c)?text(c.props.children):'').join(' ');}
const data={overview:{club:{id:'club',role:'owner',status:'approved'},members:[{id:'member',status:'approved',membership:{dueDate:'2026-11-20'}}],events:[],games:[],reports:[]} as unknown as ClubOverview,
  fixtures:{isAdmin:true,teams:[],fixtures:[{id:'fixture',canManage:true,starts_at:'2026-11-09T19:30:00Z',status:'scheduled',teamName:'Team A',opponent:'Visitors',teamSummary:{selected:3,awaiting:2,confirmed:1,declined:0}}]} as unknown as FixtureList};
beforeEach(()=>{
  jest.useFakeTimers();jest.setSystemTime(new Date('2026-10-30T12:00:00Z'));mockNavigate.mockReset();
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data},reload:jest.fn()} as never);
});
afterEach(()=>{jest.useRealTimers();jest.restoreAllMocks();});
test.each([lightColors,darkColors])('overview and attention actions open precise filtered destinations with theme colours',colors=>{
  mockColors=colors;const nodes=props(ManagementHome());
  nodes.find(p=>p.onPress&&text(p.children).includes('Confirmations'))!.onPress!();
  expect(mockNavigate).toHaveBeenLastCalledWith('ManagementFixtures',{screen:'ClubFixtures',params:{clubId:'club',filter:'pending'}});
  nodes.find(p=>p.onPress&&text(p.children).includes('2 players to confirm'))!.onPress!();
  expect(mockNavigate).toHaveBeenLastCalledWith('ManagementFixtures',{screen:'Fixture',params:{fixtureId:'fixture',pending:true}});
  nodes.find(p=>p.onPress&&text(p.children).includes('ECF renewals'))!.onPress!();
  expect(mockNavigate).toHaveBeenLastCalledWith('ManagementMembers',{screen:'ClubMemberships',params:{clubId:'club',window:'three-months'}});
  const style=nodes.find(p=>p.onPress&&text(p.children).includes('Upcoming matches'))!.style as (p:{pressed:boolean})=>{backgroundColor:string;width:string};
  expect(style({pressed:false})).toMatchObject({backgroundColor:colors.surface,width:'100%'});
});
test('captains do not get ECF administration or event posting shortcuts',()=>{
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{...data,overview:{...data.overview,club:{...data.overview.club,role:'member'}}}},reload:jest.fn()} as never);
  const content=text(ManagementHome());
  expect(content).not.toContain('ECF renewals');
  expect(content).not.toContain('Post event');
  expect(content).toContain('Fixtures');
});

// Walk raw children: Children.toArray rewrites keys and can mask collisions.
function elements(node:ReactNode):ReactElement<Props>[] {
  if(Array.isArray(node))return node.flatMap(elements);
  return isValidElement<Props>(node)?[node,...elements(node.props.children)]:[];
}
test.each([
  {kind:'lineup',label:'Lineup incomplete · Kingston A',awaiting:0,stage:'availability',screen:'FixtureLineup'},
  {kind:'confirmation',label:'2 players to confirm',awaiting:2,stage:'confirmations',screen:'Fixture'},
  {kind:'draft',label:'Draft fixture · Kingston A',awaiting:0,stage:'draft',screen:'Fixture'},
])('$kind reminders use stable fixture identities even when labels match',({kind,label,awaiting,stage,screen})=>{
  const fixtures=['first','second'].map(id=>({...data.fixtures.fixtures[0],id,teamName:'Kingston A',workflow_stage:stage,
    teamSummary:{selected:2,awaiting,confirmed:0,declined:0}}));
  const render=(rows:typeof fixtures)=>{
    jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{...data,fixtures:{...data.fixtures,fixtures:rows}}},reload:jest.fn()} as never);
    return elements(ManagementHome()).filter(node=>node.props.onPress && text(node.props.children).startsWith(label));
  };
  const reminders=render(fixtures);
  expect(reminders.map(node=>node.key)).toEqual([`${kind}:first`,`${kind}:second`]);
  reminders[1].props.onPress!();
  expect(mockNavigate).toHaveBeenLastCalledWith('ManagementFixtures',expect.objectContaining({screen,params:expect.objectContaining({fixtureId:'second'})}));
  expect(render([...fixtures].reverse()).map(node=>node.key)).toEqual([`${kind}:second`,`${kind}:first`]);
});
