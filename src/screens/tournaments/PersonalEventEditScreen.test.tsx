import {Children,isValidElement,type ReactNode} from 'react';
import type {RootScreenProps} from '@/app/navigation/routes';
import {PersonalEventEditScreen} from './PersonalEventEditScreen';
import {useFocusedData} from '@/hooks/useFocusedData';
import {savePersonalEvent} from '@/features/tournaments/personalEventRepository';

jest.mock('react',()=>({...jest.requireActual('react'),useCallback:(fn:unknown)=>fn,useState:(value:unknown)=>[value,jest.fn()]}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:'ScreenHeader'}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/hooks/useUnsavedChanges',()=>({useUnsavedChanges:()=>((fn:()=>void)=>fn())}));
jest.mock('@/features/tournaments/personalEventRepository',()=>({savePersonalEvent:jest.fn()}));
jest.mock('@/features/tournaments/tournamentRepository',()=>({getTournament:jest.fn(),getMyPlan:jest.fn()}));
jest.mock('@/features/club/clubEventForm',()=>({tournamentToClubEvent:(event:unknown)=>event}));
jest.mock('@/screens/club/components/ClubEventEditor',()=>({ClubEventEditor:'ClubEventEditor'}));
type Props={children?:ReactNode;personal?:boolean;onSave?:(input:never)=>Promise<void>};
function nodes(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...nodes(child.props.children)]:[]);}
const navigation={goBack:jest.fn(),replace:jest.fn()};
beforeEach(()=>jest.clearAllMocks());
test('creating an event uses the private checked save and opens real event details',async()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{event:null,plan:{saved:true,going:false}}},reload:jest.fn()} as never);
 jest.mocked(savePersonalEvent).mockResolvedValue('new-event');
 const tree=PersonalEventEditScreen({route:{},navigation} as unknown as RootScreenProps<'PersonalEventEdit'>);
 const editor=nodes(tree).find(node=>node.onSave)!;
 expect(editor.personal).toBe(true);
 const input={name:'Private club night'};
 await editor.onSave!(input as never);
 expect(savePersonalEvent).toHaveBeenCalledWith(input,false,undefined);
 expect(navigation.replace).toHaveBeenCalledWith('Tournament',{tournamentId:'new-event'});
});
test.each([{personal:false,canManage:true},{personal:true,canManage:false}])('an event without personal ownership has no editor (%j)',event=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{event,plan:{saved:true,going:false}}},reload:jest.fn()} as never);
 const tree=PersonalEventEditScreen({route:{params:{eventId:'other'}},navigation} as unknown as RootScreenProps<'PersonalEventEdit'>);
 expect(nodes(tree).some(node=>node.onSave)).toBe(false);
});
