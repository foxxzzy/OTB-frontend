import {supabase} from '@/lib/supabase/client';
import {getCurrentUserId} from '@/lib/supabase/currentUserId';
import {deletePersonalEvent,listPersonalEvents,savePersonalEvent} from './personalEventRepository';
import type {ClubEventInput} from '@/features/club/clubApiTypes';
jest.mock('@/lib/supabase/client',()=>({supabase:{rpc:jest.fn(),from:jest.fn()}}));
jest.mock('@/lib/supabase/currentUserId',()=>({getCurrentUserId:jest.fn()}));
jest.mock('./tournamentRepository',()=>({toTournament:(row:unknown)=>row}));
beforeEach(()=>{jest.clearAllMocks();jest.mocked(getCurrentUserId).mockResolvedValue('me');});
test('private archive is owner-scoped and paginates the whole dataset',async()=>{
 const query={select:jest.fn(),eq:jest.fn(),order:jest.fn(),range:jest.fn()};
 query.select.mockReturnValue(query);query.eq.mockReturnValue(query);query.order.mockReturnValue(query);
 query.range.mockResolvedValueOnce({data:Array.from({length:500},(_,id)=>({id})),error:null}).mockResolvedValueOnce({data:[{id:500}],error:null});
 jest.mocked(supabase.from).mockReturnValue(query as never);
 const events=await listPersonalEvents();expect(events).toHaveLength(501);
 expect(query.eq).toHaveBeenCalledWith('owner_id','me');
 expect(query.range).toHaveBeenNthCalledWith(2,500,999);
 expect(events[500]).toEqual({id:500,personal_can_manage:true});
});
test('create, edit and delete use authenticated RPCs with no client-supplied owner',async()=>{
 jest.mocked(supabase.rpc).mockResolvedValue({data:'event',error:null} as never);
 const input:ClubEventInput={name:'My event',starts_at:'2030-01-01T19:00Z',ends_at:'2030-01-01T21:00Z',club_visibility:'members'};
 expect(await savePersonalEvent(input,false)).toBe('event');
 expect(supabase.rpc).toHaveBeenLastCalledWith('save_personal_event',{p_details:{...input,chess_results_url:null},p_event:null,p_going:false});
 await savePersonalEvent(input,true,'event');
 expect(supabase.rpc).toHaveBeenLastCalledWith('save_personal_event',expect.objectContaining({p_event:'event',p_going:true}));
 await deletePersonalEvent('event');expect(supabase.rpc).toHaveBeenLastCalledWith('delete_personal_event',{p_event:'event'});
});
