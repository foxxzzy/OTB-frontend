jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
import {Children,isValidElement,type ReactNode} from 'react';
import {ManagementTabs,MANAGEMENT_TABS} from './ManagementTabs';
import {useFocusedData} from '@/hooks/useFocusedData';
import {listClubs} from '@/features/club/clubRepository';
import {listFixtures} from '@/features/club/fixtureRepository';
import {useWorkspace} from '@/features/club/WorkspaceProvider';

jest.mock('react',()=>({...jest.requireActual('react'),useCallback:(fn:unknown)=>fn,useEffect:jest.fn()}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:jest.fn()})}));
jest.mock('@react-navigation/bottom-tabs',()=>({createBottomTabNavigator:()=>({Navigator:'Navigator',Group:'Group',Screen:'Screen'})}));
jest.mock('@react-navigation/native-stack',()=>({createNativeStackNavigator:()=>({Navigator:'Stack',Screen:'Screen'})}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/club/WorkspaceProvider',()=>({useWorkspace:jest.fn()}));
jest.mock('@/features/club/clubRepository',()=>({listClubs:jest.fn()}));
jest.mock('@/features/club/fixtureRepository',()=>({listFixtures:jest.fn()}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:{}})}));
jest.mock('@/screens/club/ClubScreen',()=>({ClubScreen:()=>null}));
jest.mock('@/screens/club/ClubFixturesScreen',()=>({ClubFixturesScreen:()=>null}));
jest.mock('@/screens/club/FixtureScreen',()=>({FixtureScreen:()=>null}));
jest.mock('@/screens/club/FixtureEditScreen',()=>({FixtureEditScreen:()=>null}));
jest.mock('@/screens/club/FixtureInvitationsScreen',()=>({FixtureInvitationsScreen:()=>null}));
jest.mock('@/screens/club/FixtureLineupScreen',()=>({FixtureLineupScreen:()=>null}));
jest.mock('@/screens/club/TeamsScreen',()=>({TeamsScreen:()=>null}));
jest.mock('@/screens/club/TeamDetailsScreen',()=>({TeamDetailsScreen:()=>null}));
jest.mock('@/screens/club/ClubEventEditScreen',()=>({ClubEventEditScreen:()=>null}));
jest.mock('@/screens/club/MembersScreen',()=>({MembersScreen:()=>null}));
jest.mock('@/screens/club/ClubMembershipsScreen',()=>({ClubMembershipsScreen:()=>null}));
jest.mock('@/screens/club/ClubEventsScreen',()=>({ClubEventsScreen:()=>null}));
jest.mock('@/screens/club/ClubGamesScreen',()=>({ClubGamesScreen:()=>null}));
jest.mock('@/screens/club/SharedGameScreen',()=>({SharedGameScreen:()=>null}));
jest.mock('@/screens/club/ClubRecordsScreen',()=>({ClubRecordsScreen:()=>null,ClubRecordScreen:()=>null}));
jest.mock('@/screens/tournaments/TournamentScreen',()=>({TournamentScreen:()=>null}));
jest.mock('@/screens/tournaments/TournamentResultsScreen',()=>({TournamentResultsScreen:()=>null}));
jest.mock('@/screens/club/management/ManagementHome',()=>({ManagementHome:()=>null}));
jest.mock('@/screens/club/management/ManagementHeader',()=>({ManagementHeader:()=>null}));
type Props={children?:ReactNode;navigationKey?:string;name?:string};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
const admin={id:'admin-club',name:'Admin club',status:'approved',role:'admin'};
const captain={id:'captain-club',name:'Captain club',status:'approved',role:'member'};

beforeEach(()=>{
  jest.clearAllMocks();
  jest.mocked(useWorkspace).mockReturnValue({mode:'club',clubId:'admin-club',selectClub:jest.fn(),switchMode:jest.fn()} as never);
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:[admin,captain]},reload:jest.fn()} as never);
});
test('management uses five distinct tabs and keys their stacks to the current club',()=>{
  expect(MANAGEMENT_TABS.map(t=>t.label)).toEqual(['Home','Fixtures','Members','Events','More']);
  const nodes=props(ManagementTabs());
  expect(nodes.some(p=>p.navigationKey==='admin-club')).toBe(true);
  expect(nodes.filter(p=>p.name).map(p=>p.name)).toEqual(MANAGEMENT_TABS.map(t=>t.key));
});
test('club choices include only approved admins and server-authorised team captains',async()=>{
  jest.mocked(listClubs).mockResolvedValue([admin,captain,{id:'member-club',status:'approved',role:'member'},{id:'pending-club',status:'pending',role:'owner'}] as never);
  jest.mocked(listFixtures).mockImplementation(async id=>({teams:[{canManage:id==='captain-club'}]} as never));
  ManagementTabs();
  expect(await jest.mocked(useFocusedData).mock.calls[0][0]()).toEqual([admin,captain]);
  expect(listFixtures).not.toHaveBeenCalledWith('admin-club');
  expect(listFixtures).not.toHaveBeenCalledWith('pending-club');
});
