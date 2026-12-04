import {Children,isValidElement,type ReactNode} from 'react';
import {ClubEventRsvpActions} from './ClubEventRsvpActions';
import {setMyPlan} from '@/features/tournaments/tournamentRepository';
import {setClubRsvp} from '@/features/club/clubRepository';
import {switchCommitment,type SchedulingContext} from '@/features/club/schedulingRepository';
import type {Tournament} from '@/features/tournaments/tournamentTypes';
let mockIndex=0;let mockStates:unknown[]=[];
let mockContext:SchedulingContext;let mockPersonal=false;let mockEffects:Array<()=>void>=[];
jest.mock('react',()=>({...jest.requireActual('react'),useEffect:(fn:()=>void)=>{mockEffects.push(fn);},useCallback:(fn:unknown)=>fn,useRef:(v:unknown)=>({current:v}),useState:(v:unknown)=>{const i=mockIndex++;if(!(i in mockStates))mockStates[i]=v;return [mockStates[i],(next:unknown)=>{mockStates[i]=next;}];}}));
jest.mock('@/components/ui/BottomSheet',()=>({BottomSheet:'BottomSheet'}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:()=>({state:{status:'ready',data:mockContext},reload:jest.fn()})}));
jest.mock('@/features/tournaments/tournamentRepository',()=>({setMyPlan:jest.fn()}));
jest.mock('@/features/club/clubRepository',()=>({setClubRsvp:jest.fn()}));
jest.mock('@/features/club/schedulingRepository',()=>({getSchedulingContext:jest.fn(),switchCommitment:jest.fn()}));
type Props={children?:ReactNode;label?:string;disabled?:boolean;onPress?:()=>Promise<void>|void};
function nodes(n:ReactNode):Props[]{return Children.toArray(n).flatMap(c=>isValidElement<Props>(c)?[c.props,...nodes(c.props.children)]:[]);}
const changed=jest.fn(),refreshed=jest.fn();
const tournament={id:'target',clubId:'club',name:'Next event',endsAt:'2030-04-01T21:30:00Z',attendanceVersion:2} as Tournament;
function render(){mockIndex=0;mockEffects=[];return ClubEventRsvpActions({tournament:{...tournament,personal:mockPersonal,clubId:mockPersonal?undefined:'club'},rsvp:null,onChanged:changed,onRefresh:refreshed});}
beforeEach(()=>{jest.clearAllMocks();mockStates=[];mockPersonal=false;mockEffects=[];mockContext={requestId:'request',targetVersion:'version',canSwitch:true,reason:null,conflicts:[]};});
test('ordinary non-conflicting Going stays a simple action',async()=>{
 const view=render();expect(nodes(view).some(n=>n.label==='Switch to this event')).toBe(false);
 await nodes(view).find(n=>n.label==='Going')!.onPress!();await Promise.resolve();
 expect(setClubRsvp).toHaveBeenCalledWith('target','going',2);expect(switchCommitment).not.toHaveBeenCalled();
});
const conflict={kind:'event' as const,id:'source',club_id:'club',name:'Club night',starts_at:'2030-04-01T18:30:00Z',ends_at:'2030-04-01T21:30:00Z',version:'old',can_view:true};
function text(n:ReactNode):string{return Children.toArray(n).map(c=>typeof c==='string'?c:isValidElement<Props>(c)?text(c.props.children):'').join(' ');}
test('a clash immediately shows Switch, with warnings only after opening the popup',async()=>{
 mockContext.conflicts=[conflict];
 const view=render();expect(nodes(view).some(n=>n.label==='Going'||n.label==='Maybe')).toBe(false);
 expect(text(view)).not.toContain('You were going');
 const action=nodes(view).find(n=>n.label==='Switch to this event')!;expect(action.disabled).toBe(false);await action.onPress!();
 expect(text(render())).toContain('You were going to');expect(text(render())).not.toContain('captain will need');
 expect(switchCommitment).not.toHaveBeenCalled();
 const confirm=nodes(render()).find(n=>n.label==='Confirm switch')!;
 await Promise.all([confirm.onPress!(),confirm.onPress!()]);
 expect(switchCommitment).toHaveBeenCalledTimes(1);expect(switchCommitment).toHaveBeenCalledWith('event','target',mockContext,true);
 expect(changed).toHaveBeenCalledWith('going');expect(setClubRsvp).not.toHaveBeenCalled();
});
test('leaving a fixture gets the stronger warning, and cancelling preserves plans',async()=>{
 mockContext.conflicts=[{...conflict,kind:'fixture'}];
 await nodes(render()).find(n=>n.label==='Switch to this event')!.onPress!();
 expect(text(render())).toContain('Your captain will need to find a replacement');
 await nodes(render()).find(n=>n.label==='Keep existing plans')!.onPress!();
 expect(switchCommitment).not.toHaveBeenCalled();expect(setClubRsvp).not.toHaveBeenCalled();
});
test('a genuine scheduling restriction is explained in the popup without disabling its entry button',async()=>{
 mockContext.conflicts=[conflict];mockContext.canSwitch=false;mockContext.reason='The organiser needs to add an end time.';
 expect(nodes(render()).find(n=>n.label==='Switch to this event')!.disabled).toBe(false);
 await nodes(render()).find(n=>n.label==='Switch to this event')!.onPress!();
 expect(nodes(render()).find(n=>n.label==='Confirm switch')!.disabled).toBe(true);
 expect(text(render())).toContain(mockContext.reason);
});
test('withdrawing clears stale review and restores ordinary Going',async()=>{
 mockContext.conflicts=[conflict];await nodes(render()).find(n=>n.label==='Switch to this event')!.onPress!();
 mockContext={...mockContext,conflicts:[]};render();mockEffects.forEach(effect=>effect());
 const view=render();expect(nodes(view).some(n=>n.label==='Confirm switch'||n.label==='Switch to this event')).toBe(false);
 await nodes(view).find(n=>n.label==='Going')!.onPress!();await Promise.resolve();
 expect(setClubRsvp).toHaveBeenCalledWith('target','going',2);
});
test.each([false,true])('paid, external and personal plan switches need only popup confirmation (personal=%s)',async personal=>{
 mockPersonal=personal;mockContext.conflicts=[conflict];
 await nodes(render()).find(n=>n.label==='Switch to this event')!.onPress!();
 const confirm=nodes(render()).find(n=>n.label==='Confirm switch')!;expect(confirm.disabled).toBe(false);await confirm.onPress!();
 expect(switchCommitment).toHaveBeenCalledWith('event','target',mockContext,true);
});
test('non-club Going tracks the user plan without a club RSVP',async()=>{
 mockPersonal=true;await nodes(render()).find(n=>n.label==='Going')!.onPress!();await Promise.resolve();
 expect(setMyPlan).toHaveBeenCalledWith('target',{saved:true,going:true},2);expect(setClubRsvp).not.toHaveBeenCalled();
});
