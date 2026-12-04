import {Children,isValidElement,type ReactNode} from 'react';
import type {RootScreenProps} from '@/app/navigation/routes';
import {ClubEventEditScreen} from './ClubEventEditScreen';
import {useFocusedData} from '@/hooks/useFocusedData';
import {saveClubEvent} from '@/features/club/clubRepository';

const mockBack=jest.fn(),mockReplace=jest.fn();
jest.mock('react',()=>({...jest.requireActual('react'),useCallback:(fn:unknown)=>fn,useState:(v:unknown)=>[v,jest.fn()]}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:'ScreenHeader'}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/hooks/useUnsavedChanges',()=>({useUnsavedChanges:()=>((fn:()=>void)=>fn())}));
jest.mock('@/features/club/WorkspaceProvider',()=>({useWorkspace:()=>({mode:'club'})}));
jest.mock('@/features/club/workspaceState',()=>({canManageClub:()=>true}));
jest.mock('@/features/club/clubRepository',()=>({getClub:jest.fn(),saveClubEvent:jest.fn()}));
jest.mock('@/features/tournaments/tournamentRepository',()=>({getTournament:jest.fn()}));
jest.mock('@/features/club/clubEventForm',()=>({tournamentToClubEvent:(event:unknown)=>event}));
jest.mock('./components/ClubEventEditor',()=>({ClubEventEditor:'ClubEventEditor'}));
type Props={children?:ReactNode;event?:unknown;onSave?:(input:never)=>Promise<void>};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
function render(eventClub='club'){
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{overview:{club:{name:'Chess club'}},event:{id:'event',clubId:eventClub,canManage:true,venue:'Original hall'}}},reload:jest.fn()} as never);
  return props(ClubEventEditScreen({route:{params:{clubId:'club',eventId:'event'}},navigation:{goBack:mockBack,replace:mockReplace}} as unknown as RootScreenProps<'ClubEventEdit'>));
}
beforeEach(()=>jest.clearAllMocks());
test('editing saves to the existing event ID and returns to its details without replacing the record',async()=>{
  const editor=render().find(p=>p.onSave)!;
  expect(editor.event).toEqual(expect.objectContaining({venue:'Original hall'}));
  const input={name:'Updated event',venue:'Original hall'};
  await editor.onSave!(input as never);
  expect(saveClubEvent).toHaveBeenCalledWith('club',input,'event');
  expect(mockBack).toHaveBeenCalled();expect(mockReplace).not.toHaveBeenCalled();
});
test('an event belonging to another club never exposes an editor',()=>{
  expect(render('another-club').some(p=>p.onSave)).toBe(false);
});
