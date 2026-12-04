import {Children,isValidElement,type ReactNode} from 'react';
import type {RootScreenProps} from '@/app/navigation/routes';
import {FixtureInvitationsScreen} from './FixtureInvitationsScreen';
import {useFocusedData} from '@/hooks/useFocusedData';
import {inviteFixturePlayers} from '@/features/club/fixtureRepository';
let mockIndex=0,mockReview=false;
const mockBack=jest.fn();
const fixture={id:'fixture',club_id:'club',team_id:'team',teamName:'Kingston A',opponent:'Visitors',workflow_stage:'draft',status:'scheduled',starts_at:'2030-11-09T19:30:00Z',canManage:true,updated_at:'version'};
const mockMembers=Array.from({length:7},(_,i)=>({id:String(i+1),name:`Member ${i+1}`}));
jest.mock('react',()=>({...jest.requireActual('react'),useEffect:jest.fn(),useCallback:(fn:unknown)=>fn,useRef:(v:unknown)=>({current:v}),useState:(v:unknown)=>{
  const index=mockIndex++;return [index===2?['6','7']:index===8 && mockReview?{fixture,ids:mockMembers.map(m=>m.id)}:v,jest.fn()];
}}));
jest.mock('@/components/layout/BackButton',()=>({BackButton:'BackButton'}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:'ScreenHeader'}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/hooks/useUnsavedChanges',()=>({useUnsavedChanges:()=>((fn:()=>void)=>fn())}));
jest.mock('@/features/club/fixtureRepository',()=>({getFixture:jest.fn(),inviteFixturePlayers:jest.fn()}));
type Props={children?:ReactNode;label?:string;onPress?:()=>Promise<void>};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
function render(canManage=true){mockIndex=0;jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{fixture:{...fixture,canManage},teams:[{id:'team',name:'Kingston A',memberIds:['1','2','3','4','5']}],members:mockMembers,invitations:[],assignments:[]}},reload:jest.fn()} as never);return props(FixtureInvitationsScreen({route:{params:{fixtureId:'fixture'}},navigation:{goBack:mockBack}} as unknown as RootScreenProps<'FixtureInvitations'>));}
beforeEach(()=>{jest.clearAllMocks();mockReview=false;});
test('team membership plus extra players previews seven unique recipients and sends the reviewed version',async()=>{
  expect(render().some(p=>p.label==='Review 7 recipients')).toBe(true);expect(inviteFixturePlayers).not.toHaveBeenCalled();
  mockReview=true;const send=render().find(p=>p.label==='Send availability requests')!.onPress!;
  await Promise.all([send(),send()]);
  expect(inviteFixturePlayers).toHaveBeenCalledTimes(1);
  expect(inviteFixturePlayers).toHaveBeenCalledWith(expect.objectContaining({updated_at:'version'}),{mode:'team',recipient_team_id:'team',extra_ids:['6','7'],preview_ids:['1','2','3','4','5','6','7']});
  expect(mockBack).toHaveBeenCalled();
});
test('ordinary members cannot open invitation controls',()=>{mockReview=true;expect(render(false).some(p=>p.label==='Send availability requests')).toBe(false);});
