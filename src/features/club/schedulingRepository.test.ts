import {supabase} from '@/lib/supabase/client';
import {getSchedulingContext,switchCommitment,type SchedulingContext} from './schedulingRepository';
jest.mock('@/lib/supabase/client',()=>({supabase:{rpc:jest.fn()}}));
const context:SchedulingContext={requestId:'request',targetVersion:'selection-version',canSwitch:true,reason:null,conflicts:[{kind:'event',id:'original',club_id:'club',name:'Club night',starts_at:'2030-04-01T18:30:00Z',ends_at:'2030-04-01T21:30:00Z',version:'original-version',can_view:true}]};
beforeEach(()=>{jest.clearAllMocks();jest.mocked(supabase.rpc).mockResolvedValue({data:null,error:null} as never);});
test('the context and atomic switch derive the player from their Supabase token, never supplied user IDs',async()=>{
 jest.mocked(supabase.rpc).mockResolvedValueOnce({data:context,error:null} as never);
 expect(await getSchedulingContext('fixture','selected')).toEqual(context);
 expect(supabase.rpc).toHaveBeenLastCalledWith('my_scheduling_context',{p_kind:'fixture',p_target:'selected'});
 await switchCommitment('fixture','selected',context);
 expect(supabase.rpc).toHaveBeenLastCalledWith('switch_my_commitment',{p_target_kind:'fixture',p_target:'selected',p_target_version:'selection-version',p_origin_kind:'event',p_origin:'original',p_origin_version:'original-version',p_request:'request'});
});
test('multiple existing plans never cause an arbitrary or mass withdrawal',async()=>{
 await expect(switchCommitment('event','target',{...context,conflicts:[...context.conflicts,...context.conflicts]})).rejects.toThrow('Review your plans');
 expect(supabase.rpc).not.toHaveBeenCalled();
});
test('a blocked scheduling context cannot switch, and database failures do not claim success',async()=>{
 await expect(switchCommitment('event','paid',{...context,canSwitch:false,reason:'Contact the organiser'})).rejects.toThrow('Contact the organiser');
 jest.mocked(supabase.rpc).mockResolvedValue({error:{message:'Your selection changed'},data:null} as never);
 await expect(switchCommitment('fixture','selected',context)).rejects.toThrow('Your selection changed');
});
