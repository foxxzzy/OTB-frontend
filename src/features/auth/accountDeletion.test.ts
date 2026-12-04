import type {Session} from '@supabase/supabase-js';
import {supabase} from '@/lib/supabase/client';
import {deleteOwnAccount} from './accountDeletion';

jest.mock('@/lib/supabase/client',()=>({supabase:{auth:{getSession:jest.fn()}}}));
const originalFetch=global.fetch,originalUrl=process.env.EXPO_PUBLIC_API_URL;
const mockFetch=jest.fn<ReturnType<typeof fetch>,Parameters<typeof fetch>>();
const reply=(status:number,body:unknown={})=>({status,ok:status<400,json:async()=>body}) as Response;
beforeEach(()=>{
 jest.useFakeTimers();mockFetch.mockReset();global.fetch=mockFetch;process.env.EXPO_PUBLIC_API_URL='https://account-test.invalid';
 jest.mocked(supabase.auth.getSession).mockResolvedValue({data:{session:{user:{id:'original'},access_token:'synthetic'} as Session},error:null});
});
afterEach(()=>{expect(jest.getTimerCount()).toBe(0);jest.useRealTimers();global.fetch=originalFetch;if(originalUrl===undefined)delete process.env.EXPO_PUBLIC_API_URL;else process.env.EXPO_PUBLIC_API_URL=originalUrl;});
test('confirmed deletion uses the signed-in account, explicit confirmation and the real shared transport',async()=>{
 mockFetch.mockResolvedValue(reply(204));await expect(deleteOwnAccount('original','current password','DELETE')).resolves.toBeUndefined();
 expect(mockFetch).toHaveBeenCalledTimes(1);expect(mockFetch).toHaveBeenCalledWith('https://account-test.invalid/api/me/account',expect.objectContaining({method:'DELETE',body:JSON.stringify({password:'current password',confirmation:'DELETE'}),headers:expect.objectContaining({Authorization:'Bearer synthetic'})}));
});
test('ownership errors stay actionable, while backend outages are ambiguous and never automatically replay deletion',async()=>{
 mockFetch.mockResolvedValueOnce(reply(409,{error:'Transfer ownership first.'}));await expect(deleteOwnAccount('original','password','DELETE')).rejects.toThrow('Transfer ownership first.');
 mockFetch.mockResolvedValueOnce(reply(503));await expect(deleteOwnAccount('original','password','DELETE')).rejects.toMatchObject({uncertainWrite:true,message:expect.stringContaining('couldn’t confirm account deletion')});expect(mockFetch).toHaveBeenCalledTimes(2);
});
test('an indefinitely pending deletion aborts at its deadline without retry or leftover timers',async()=>{
 mockFetch.mockImplementation(()=>new Promise(()=>{}));const result=deleteOwnAccount('original','password','DELETE');
 const assertion=expect(result).rejects.toMatchObject({kind:'timeout',message:expect.stringContaining('couldn’t confirm account deletion')});
 await jest.advanceTimersByTimeAsync(30_000);await assertion;expect(mockFetch).toHaveBeenCalledTimes(1);expect(mockFetch.mock.calls[0][1]?.signal?.aborted).toBe(true);
});
test('a changed account is rejected before any destructive HTTP request',async()=>{
 await expect(deleteOwnAccount('previous','password','DELETE')).rejects.toMatchObject({kind:'cancelled'});expect(mockFetch).not.toHaveBeenCalled();
});
