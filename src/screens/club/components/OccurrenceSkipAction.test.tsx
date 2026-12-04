import {Children,isValidElement,type ReactNode} from 'react';
import {DataAccessError} from '@/lib/supabase/dataErrors';
import {OccurrenceSkipAction} from './OccurrenceSkipAction';
import {previewClubOccurrence,skipClubOccurrence} from '@/features/club/clubRepository';
let mockIndex=0;let mockStates:unknown[]=[];
jest.mock('react',()=>({...jest.requireActual('react'),useRef:(v:unknown)=>({current:v}),useState:(v:unknown)=>{const i=mockIndex++;if(!(i in mockStates))mockStates[i]=v;return [mockStates[i],(next:unknown)=>{mockStates[i]=next;}];}}));
jest.mock('@/components/layout/BackButton',()=>({BackButton:'BackButton'}));
jest.mock('@/features/club/clubRepository',()=>({previewClubOccurrence:jest.fn(),skipClubOccurrence:jest.fn()}));
type Props={children?:ReactNode;label?:string;onPress?:()=>Promise<void>};
function nodes(n:ReactNode):Props[]{return Children.toArray(n).flatMap(c=>isValidElement<Props>(c)?[c.props,...nodes(c.props.children)]:[]);}
function words(n:ReactNode):string{return Children.toArray(n).map(c=>typeof c==='string'||typeof c==='number'?String(c):isValidElement<Props>(c)?words(c.props.children):'').join(' ');}
const saved=jest.fn();
function render(skipped=false){mockIndex=0;return OccurrenceSkipAction({seriesId:'series',date:'2027-04-05',skipped,onSaved:saved});}
beforeEach(()=>{jest.clearAllMocks();mockStates=[];jest.mocked(previewClubOccurrence).mockResolvedValue({originalLocal:'2027-04-05T19:30:00',eventId:'event',goingCount:4,skipped:false});});
test('preview shows affected attendance before one deduplicated skip request',async()=>{
 await nodes(render()).find(n=>n.label==='Skip this date')!.onPress!();
 const view=render();expect(words(view)).toContain('4 confirmed attendees');
 const action=nodes(view).find(n=>n.label==='Confirm skip')!;
 await Promise.all([action.onPress!(),action.onPress!()]);
 expect(skipClubOccurrence).toHaveBeenCalledTimes(1);
 expect(skipClubOccurrence).toHaveBeenCalledWith('series','2027-04-05T19:30:00',true,4);
 expect(saved).toHaveBeenCalledTimes(1);
});
test('restore explicitly explains that attendance is not reconfirmed',async()=>{
 jest.mocked(previewClubOccurrence).mockResolvedValue({originalLocal:'2027-04-05T19:30:00',eventId:'event',goingCount:0,skipped:true});
 await nodes(render(true)).find(n=>n.label==='Restore this date')!.onPress!();
 const view=render(true);expect(words(view)).toContain('Members must confirm again');
 const targets=nodes(view).filter(n=>n.label==='Restore this date');
 await targets[targets.length-1].onPress!();
 expect(skipClubOccurrence).toHaveBeenCalledWith('series','2027-04-05T19:30:00',false,0);
});
test('changed attendance reloads the warning and never reports success',async()=>{
 await nodes(render()).find(n=>n.label==='Skip this date')!.onPress!();
 jest.mocked(skipClubOccurrence).mockRejectedValue(new DataAccessError('Attendance changed'));
 jest.mocked(previewClubOccurrence).mockResolvedValue({originalLocal:'2027-04-05T19:30:00',eventId:'event',goingCount:5,skipped:false});
 await nodes(render()).find(n=>n.label==='Confirm skip')!.onPress!();
 expect(words(render())).toContain('5 confirmed attendees');expect(words(render())).toContain('Attendance changed');expect(saved).not.toHaveBeenCalled();
});
