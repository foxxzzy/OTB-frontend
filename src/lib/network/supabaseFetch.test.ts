import {createClient} from '@supabase/supabase-js';
import {supabaseFetch} from './supabaseFetch';
import {toDataAccessError} from '@/lib/supabase/dataErrors';
import {setConnectivity} from './connectivity';

const originalFetch=global.fetch;
const transport=jest.fn();
beforeEach(()=>{jest.useFakeTimers();global.fetch=transport;transport.mockReset();setConnectivity('unknown');});
afterEach(()=>{global.fetch=originalFetch;expect(jest.getTimerCount()).toBe(0);jest.useRealTimers();});
test('successful JSON and empty responses survive response buffering',async()=>{
 transport.mockResolvedValueOnce(new Response(JSON.stringify({id:'game'}),{headers:{'Content-Type':'application/json'}}));
 expect(await (await supabaseFetch('https://example.test/rest/v1/games')).json()).toEqual({id:'game'});
 transport.mockResolvedValueOnce(new Response(null,{status:204}));
 expect((await supabaseFetch('https://example.test/rest/v1/games',{method:'DELETE'})).status).toBe(204);
});
test('SDK integration does not multiply transient read retries',async()=>{
 const db=createClient('https://example.test','public-test-key',{global:{fetch:supabaseFetch},db:{retry:false},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 transport.mockImplementation(async()=>new Response('Gateway unavailable',{status:503}));
 const result=Promise.resolve(db.from('games').select('id'));
 await jest.advanceTimersByTimeAsync(500);
 const {error}=await result;expect(error?.code).toBe('OTB_SERVER');expect(transport).toHaveBeenCalledTimes(2);
 expect(toDataAccessError(error!,'fallback')).toMatchObject({kind:'server'});
});
test('SDK writes are sent once; uncertainty remains available to the UI',async()=>{
 transport.mockRejectedValue(new TypeError('network reset'));
 const response=await supabaseFetch('https://example.test/rest/v1/rpc/save_game',{method:'POST'});
 const failure=toDataAccessError(await response.json(),'fallback');
 expect(failure).toMatchObject({kind:'connection',uncertainWrite:true});expect(failure.message).toContain('Reload before');expect(transport).toHaveBeenCalledTimes(1);
});
test('a stalled response body is bounded and its fetch is aborted',async()=>{
 let signal!:AbortSignal;
 transport.mockImplementation((_url,init)=>{signal=init.signal;return Promise.resolve({status:200,arrayBuffer:()=>new Promise(()=>{})});});
 const result=supabaseFetch('https://example.test/rest/v1/rpc/read',{method:'POST'});
 await jest.advanceTimersByTimeAsync(15_000);
 expect((await (await result).json()).code).toBe('OTB_TIMEOUT');expect(signal.aborted).toBe(true);
});
test('auth receives its original HTTP failure so the SDK can distinguish service errors from connectivity',async()=>{
 transport.mockResolvedValue(new Response(JSON.stringify({message:'Database error saving new user'}),{status:500}));
 const response=await supabaseFetch('https://example.test/auth/v1/signup',{method:'POST'});
 expect(response.status).toBe(500);expect(transport).toHaveBeenCalledTimes(1);
});
test('Request objects preserve their URL, method and cancellation signal',async()=>{
 const controller=new AbortController();transport.mockImplementation(()=>new Promise(()=>{}));
 const result=supabaseFetch(new Request('https://example.test/rest/v1/games',{signal:controller.signal}));
 await jest.advanceTimersByTimeAsync(1);controller.abort();
 expect((await (await result).json()).code).toBe('OTB_CANCELLED');expect(transport).toHaveBeenCalledTimes(1);
});
