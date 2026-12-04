import {Children,isValidElement,type ReactNode} from 'react';
import type {RootScreenProps} from '@/app/navigation/routes';
import {FixtureEditScreen} from './FixtureEditScreen';
import {useFocusedData} from '@/hooks/useFocusedData';
let mockMode='user';
jest.mock('react',()=>({...jest.requireActual('react'),useCallback:(fn:unknown)=>fn,useState:(v:unknown)=>[v,jest.fn()]}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:'ScreenHeader'}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/hooks/useUnsavedChanges',()=>({useUnsavedChanges:()=>((fn:()=>void)=>fn())}));
jest.mock('@/features/club/WorkspaceProvider',()=>({useWorkspace:()=>({mode:mockMode})}));
jest.mock('@/features/club/fixtureRepository',()=>({listFixtures:jest.fn(),getFixture:jest.fn()}));
jest.mock('./components/FixtureEditor',()=>({FixtureEditor:'FixtureEditor'}));
type Props={children?:ReactNode;teams?:Array<{id:string}>;captainOnly?:boolean;onSaved?:(id:string)=>void};
function props(n:ReactNode):Props[]{return Children.toArray(n).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
const mockReplace=jest.fn();
function render(){
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{list:{clubName:'Club',fixtures:[],teams:[{id:'captained',canManage:true,canCaptain:true},{id:'admin-only',canManage:true,canCaptain:false}]},detail:null}},reload:jest.fn()} as never);
  return props(FixtureEditScreen({route:{params:{clubId:'club',teamId:'captained'}},navigation:{replace:mockReplace}} as unknown as RootScreenProps<'FixtureEdit'>));
}
beforeEach(()=>{jest.clearAllMocks();mockMode='user';});
test('Personal creation only receives actual captain teams, even for a club administrator',()=>{
  const editor=render().find(p=>p.teams)!;
  expect(editor.teams?.map(t=>t.id)).toEqual(['captained']);expect(editor.captainOnly).toBe(true);
  editor.onSaved!('new-fixture');expect(mockReplace).toHaveBeenCalledWith('Fixture',{fixtureId:'new-fixture',manage:true});
});
test('the separate administrator workflow retains authorised club-wide teams',()=>{
  mockMode='club';expect(render().find(p=>p.teams)!.teams?.map(t=>t.id)).toEqual(['captained','admin-only']);
});
