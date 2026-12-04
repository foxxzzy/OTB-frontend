jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
import {Children,isValidElement,type ReactNode} from 'react';
import type {RootScreenProps} from '@/app/navigation/routes';
import {TeamDetailsScreen} from './TeamDetailsScreen';
import {useFocusedData} from '@/hooks/useFocusedData';
import {renameTeam,setTeamCaptain,setTeamMember,deleteTeam} from '@/features/club/fixtureRepository';

let mockIndex=0;
let mockState:Record<number,unknown>={};
let mockAdmin=true;const mockBack=jest.fn();
const mockTeam={id:'team',club_id:'club',name:'Team A',memberIds:['one','two'],captains:['one'],updated_at:'opening-version'};
jest.mock('react',()=>({...jest.requireActual('react'),useEffect:jest.fn(),useCallback:(fn:unknown)=>fn,useRef:(v:unknown)=>({current:v}),useState:(v:unknown)=>{
  const index=mockIndex++;
  return [Object.prototype.hasOwnProperty.call(mockState,index)?mockState[index]:v,jest.fn()];
}}));
jest.mock('@/components/layout/BackButton',()=>({BackButton:'BackButton'}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:'ScreenHeader'}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/hooks/useUnsavedChanges',()=>({useUnsavedChanges:jest.fn(()=>((action:()=>void)=>action())),confirmDiscardChanges:jest.fn()}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));
jest.mock('@/features/club/WorkspaceProvider',()=>({useWorkspace:()=>({mode:'club'})}));
jest.mock('@/features/club/fixtureRepository',()=>({listTeams:jest.fn(),renameTeam:jest.fn(),setTeamCaptain:jest.fn(),setTeamMember:jest.fn(),deleteTeam:jest.fn()}));
type Props={children?:ReactNode;label?:string;onPress?:()=>Promise<void>};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
function render(){
  mockIndex=0;
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{clubName:'Chess club',isAdmin:mockAdmin,teams:[{...mockTeam,updated_at:'polled-version'}],members:[{id:'one',name:'First member'},{id:'two',name:'Second member'}]}},reload:jest.fn()} as never);
  return props(TeamDetailsScreen({route:{params:{clubId:'club',teamId:'team'}},navigation:{canGoBack:()=>true,goBack:mockBack}} as unknown as RootScreenProps<'TeamDetails'>));
}
beforeEach(()=>{jest.clearAllMocks();mockAdmin=true;mockState={6:mockTeam};});
test('renaming keeps the reviewed version even when background polling returns a newer team',async()=>{
  mockState={0:'rename',1:'New team name',6:mockTeam};
  await render().find(p=>p.label==='Save team name')!.onPress!();
  expect(renameTeam).toHaveBeenCalledWith(mockTeam,'New team name');
});
test('captain replacement uses the reviewed team version and an explicit replacement flag',async()=>{
  mockState={2:'two',5:true,6:mockTeam};
  await render().find(p=>p.label==='Confirm captain change')!.onPress!();
  expect(setTeamCaptain).toHaveBeenCalledWith('club','team','two',true,'opening-version',true);
});
test('removing a team member calls the team relationship operation; non-admins get no management controls',async()=>{
  mockState={2:'two',3:true,6:mockTeam};
  await render().find(p=>p.label==='Confirm removal from team')!.onPress!();
  expect(setTeamMember).toHaveBeenCalledWith(mockTeam,'two',false);
  mockAdmin=false;
  expect(render().some(p=>p.label==='Confirm removal from team'||p.label==='Add players')).toBe(false);
});

test('only admins see team deletion and it requires the explicit permanent-delete confirmation',async()=>{
 expect(render().some(p=>p.label==='Delete team')).toBe(true);
 expect(render().some(p=>p.label==='Delete team permanently')).toBe(false);
 mockAdmin=false;mockState={0:'delete',6:mockTeam};
 expect(render().some(p=>p.label==='Delete team'||p.label==='Delete team permanently')).toBe(false);
});
test('confirmed team deletion uses the reviewed row version and returns to Teams',async()=>{
 mockState={0:'delete',6:mockTeam};jest.mocked(deleteTeam).mockResolvedValue(undefined);
 await render().find(p=>p.label==='Delete team permanently')!.onPress!();
 expect(deleteTeam).toHaveBeenCalledWith(mockTeam);expect(mockBack).toHaveBeenCalledTimes(1);
});
test('failed team deletion keeps the user on the screen',async()=>{
 mockState={0:'delete',6:mockTeam};jest.mocked(deleteTeam).mockRejectedValue(new Error('Team has fixtures'));
 await render().find(p=>p.label==='Delete team permanently')!.onPress!();
 expect(mockBack).not.toHaveBeenCalled();
});
