jest.mock('@/features/moderation/safetyRepository',()=>({getSafetyStatus:jest.fn(async()=>({rulesAccepted:false,suspended:false,moderator:false}))}));
import {supabase} from '@/lib/supabase/client';
import {getMyProfile,updateMyProfileSettings} from './profileRepository';
jest.mock('@/lib/supabase/client',()=>({supabase:{from:jest.fn(),rpc:jest.fn(async()=>({data:{birthComplete:false,ecfComplete:false},error:null}))}}));
jest.mock('@/lib/supabase/currentUserId',()=>({getCurrentUserId:async()=> 'new-user'}));
test('a newly created account normalises its unset database username for onboarding',async()=>{
 const query={select:jest.fn(),eq:jest.fn(),single:jest.fn()};query.select.mockReturnValue(query);query.eq.mockReturnValue(query);
 query.single.mockResolvedValue({data:{id:'new-user',player_id:null,username:null,display_name:'New Player',game_visibility:'private',notifications_enabled:true,ecf_code:null,fide_id:null},error:null});
 jest.mocked(supabase.from).mockReturnValue(query as never);
 const profile=await getMyProfile();
 expect(profile.username).toBe('');expect(profile.playerId).toBeNull();
 expect(!profile.displayName || !profile.username).toBe(true);
});
test('the app still requires a valid chosen username when saving profile setup',async()=>{
 await expect(updateMyProfileSettings({username:''})).rejects.toThrow('Choose a username.');
});
