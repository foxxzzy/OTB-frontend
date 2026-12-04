import {Children,isValidElement,type ReactNode} from 'react';
import type {RootScreenProps} from '@/app/navigation/routes';
import {FixtureLineupScreen} from './FixtureLineupScreen';
import {useFocusedData} from '@/hooks/useFocusedData';
import {setFixtureBoard} from '@/features/club/fixtureRepository';
let mockIndex=0,mockEditing=false,mockManual=false;
const fixture={id:'fixture',club_id:'club',expected_boards:6,teamName:'Team A',opponent:'Visitors',status:'scheduled',starts_at:'2030-11-09T19:30:00Z',workflow_stage:'selection',canManage:true,updated_at:'old-version'};
jest.mock('react',()=>({...jest.requireActual('react'),useCallback:(fn:unknown)=>fn,useEffect:jest.fn(),useRef:(v:unknown)=>({current:v}),useState:(v:unknown)=>{
  const index=mockIndex++;return [index===1 && mockEditing?{board:2,fixture,assignment:null}:index===2?'player':index===6 && mockEditing?(mockManual?'manual':'otb'):index===7 && mockManual?'Guest Person':index===10 && mockManual?true:index===11 && mockManual?2:v,jest.fn()];
}}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:jest.requireActual('@/styles/colors').lightColors})}));
jest.mock('@/components/layout/BackButton',()=>({BackButton:'BackButton'}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:'ScreenHeader'}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/hooks/useUnsavedChanges',()=>({useUnsavedChanges:jest.fn()}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));
jest.mock('@/features/club/fixtureRepository',()=>({getFixture:jest.fn(),setFixtureBoard:jest.fn(),fixtureAction:jest.fn()}));
type Props={children?:ReactNode;label?:string;onPress?:()=>Promise<void>};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
function render(canManage=true){mockIndex=0;jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{fixture:{...fixture,updated_at:'new-version',canManage},members:[{id:'player',name:'Available player'},{id:'closed',name:'Previously available'},{id:'pending',name:'Awaiting'},{id:'unavailable',name:'Unavailable'},{id:'conflict',name:'Busy elsewhere',conflict:true}],invitations:[{profile_id:'player',response:'available'},{profile_id:'closed',response:'available',selection_status:'not_selected'},{profile_id:'pending',response:'awaiting'},{profile_id:'unavailable',response:'unavailable'},{profile_id:'conflict',response:'available'}],assignments:[]}},reload:jest.fn()} as never);return props(FixtureLineupScreen({route:{params:{fixtureId:'fixture'}},navigation:{navigate:jest.fn()}} as unknown as RootScreenProps<'FixtureLineup'>));}
beforeEach(()=>{jest.clearAllMocks();mockEditing=false;mockManual=false;});
test('the lineup uses the fixture board count, with no hardcoded four-board assumption',()=>{expect(render().filter(p=>p.label==='Choose player')).toHaveLength(6);expect(render(false).some(p=>p.label==='Choose player')).toBe(false);});
test('a board edit retains its opening version despite polling updates, so concurrent edits cannot be silently overwritten',async()=>{
  mockEditing=true;await render().find(p=>p.label==='Save board')!.onPress!();
  expect(setFixtureBoard).toHaveBeenCalledWith(expect.objectContaining({updated_at:'old-version'}),2,'player',null,undefined);
});

test('the board picker contains only available registered players with no scheduling conflict',()=>{
  mockEditing=true;
  const picker=render().find(p=>Array.isArray((p as {members?:unknown}).members)) as unknown as {members:Array<{id:string}>};
  expect(picker.members.map(m=>m.id)).toEqual(['player']);
});
test('a non-app player is saved with explicit agreement and without a registered profile ID',async()=>{
  mockEditing=true;mockManual=true;
  await render().find(p=>p.label==='Save captain-confirmed player')!.onPress!();
  expect(setFixtureBoard).toHaveBeenCalledWith(expect.objectContaining({updated_at:'old-version'}),2,null,null,{manual:{name:'Guest Person',ecf_code:null,notes:null,agreed:true}});
});
