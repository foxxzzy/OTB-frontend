import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase/client';
import { apiRequest, ApiError } from './client';

jest.mock('@/lib/supabase/client', () => ({ supabase: { auth: { getSession: jest.fn(),refreshSession:jest.fn() } } }));

const originalFetch = global.fetch;
const originalUrl = process.env.EXPO_PUBLIC_API_URL;
const mockFetch = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>();
const session = { access_token: 'test-access-token' } as Session;
const response = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://bff.example/';
  global.fetch = mockFetch;
  mockFetch.mockReset();
  jest.mocked(supabase.auth.refreshSession).mockReset();
  jest.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session }, error: null });
});

afterAll(() => {
  global.fetch = originalFetch;
  if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = originalUrl;
});

test('BFF requests use the existing Supabase session, normalized base URL and JSON body', async () => {
  mockFetch.mockResolvedValue(response({ connected: true }));
  expect(await apiRequest('/me/ecf/claim', { method: 'POST', body: { ecfCode: '123456A' } })).toEqual({ connected: true });
  expect(mockFetch).toHaveBeenCalledWith('https://bff.example/api/me/ecf/claim', expect.objectContaining({
    method: 'POST', headers: { Authorization: 'Bearer test-access-token', Accept: 'application/json', 'Content-Type': 'application/json' },
    body: '{"ecfCode":"123456A"}', signal: expect.anything(),
  }));
});

test('missing config or session blocks requests instead of using an anonymous client', async () => {
  delete process.env.EXPO_PUBLIC_API_URL;
  await expect(apiRequest('/me/ecf')).rejects.toThrow('App services are unavailable');
  process.env.EXPO_PUBLIC_API_URL = 'https://bff.example';
  jest.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null }, error: null });
  await expect(apiRequest('/me/ecf')).rejects.toMatchObject({ status: 401 });
  expect(mockFetch).not.toHaveBeenCalled();
});
test('an account-bound write cannot use a replacement account session',async()=>{
 jest.mocked(supabase.auth.getSession).mockResolvedValue({data:{session:{...session,user:{id:'replacement-account'}}},error:null} as never);
 await expect(apiRequest('/me/notification-preferences',{method:'PUT',body:{reminders_enabled:false},expectedUserId:'original-account'})).rejects.toMatchObject({kind:'cancelled'});expect(mockFetch).not.toHaveBeenCalled();
});
test('an account-bound read cannot retry with a different refreshed account',async()=>{
 jest.mocked(supabase.auth.getSession).mockResolvedValue({data:{session:{...session,user:{id:'original-account'}}},error:null} as never);
 jest.mocked(supabase.auth.refreshSession).mockResolvedValue({data:{session:{...session,user:{id:'replacement-account'}}},error:null} as never);
 mockFetch.mockResolvedValue(response({},401));await expect(apiRequest('/me/notifications',{expectedUserId:'original-account'})).rejects.toMatchObject({kind:'cancelled'});expect(mockFetch).toHaveBeenCalledTimes(1);
});

test('release builds never send bearer tokens over HTTP; development still supports phone LAN access', async () => {
  const development = jest.replaceProperty(global as typeof global & { __DEV__: boolean }, '__DEV__', false);
  try {
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.10:3000';
    await expect(apiRequest('/me/ecf')).rejects.toThrow('secure HTTPS');
    expect(mockFetch).not.toHaveBeenCalled();
  } finally { development.restore(); }
  mockFetch.mockResolvedValue(response({ ok: true }));
  await expect(apiRequest('/me/ecf')).resolves.toEqual({ ok: true });
});

test('API errors preserve status and safe messages; network failures do not become missing identities', async () => {
  mockFetch.mockResolvedValue(response({ error: 'ECF identity conflicts with another account' }, 409));
  await expect(apiRequest('/me/ecf/claim')).rejects.toEqual(new ApiError(409, 'ECF identity conflicts with another account'));
  mockFetch.mockRejectedValue(new TypeError('offline'));
  await expect(apiRequest('/me/ecf')).rejects.toThrow('Can’t connect to the server right now.');
});

test('disconnect accepts a successful empty 204 response', async () => {
  mockFetch.mockResolvedValue(response(undefined, 204));
  await expect(apiRequest('/me/ecf', { method: 'DELETE' })).resolves.toBeUndefined();
});

test('ordinary reads abort within 20 seconds including their single retry',async()=>{
 jest.useFakeTimers();try{
  const signals:AbortSignal[]=[];mockFetch.mockImplementation((_input,options)=>{signals.push(options!.signal!);return new Promise(()=>{});});
  const result=apiRequest('/hanging').catch(error=>error);
  await jest.advanceTimersByTimeAsync(20_000);
  expect(await result).toMatchObject({kind:'timeout'});expect(signals).toHaveLength(2);expect(signals.every(s=>s.aborted)).toBe(true);
  expect(jest.getTimerCount()).toBe(0);
 }finally{jest.useRealTimers();}
});
test('stalled JSON bodies time out too and mutations cannot replay',async()=>{
 jest.useFakeTimers();try{
  mockFetch.mockResolvedValue({...response(null),json:()=>new Promise(()=>{})} as Response);
  const result=apiRequest('/save',{method:'POST'}).catch(error=>error);
  await jest.advanceTimersByTimeAsync(15_000);
  expect(await result).toMatchObject({kind:'timeout'});expect(mockFetch).toHaveBeenCalledTimes(1);expect(jest.getTimerCount()).toBe(0);
 }finally{jest.useRealTimers();}
});
test.each([400,401,403,404,429])('HTTP %s cannot trigger ordinary retry loops',async status=>{
 mockFetch.mockResolvedValue(response({error:'detail'},status));
 jest.mocked(supabase.auth.refreshSession).mockResolvedValue({data:{session:null,user:null},error:null});
 await expect(apiRequest('/status')).rejects.toMatchObject({status});expect(mockFetch).toHaveBeenCalledTimes(1);
});
test('a service outage retries once, retains status, and does not expose HTML as a network error',async()=>{
 jest.useFakeTimers();try{
  mockFetch.mockResolvedValue({status:503,ok:false,json:async()=>{throw new SyntaxError('HTML');}} as never);
  const result=apiRequest('/outage').catch(error=>error);await jest.advanceTimersByTimeAsync(500);
  expect(await result).toMatchObject({kind:'server',status:503,message:'The service is temporarily unavailable.'});expect(mockFetch).toHaveBeenCalledTimes(2);
 }finally{jest.useRealTimers();}
});
test('simultaneous identical reads share transport, cancelling one keeps the other alive',async()=>{
 let resolve!:(value:Response)=>void;let signal!:AbortSignal;
 mockFetch.mockImplementation((_input,options)=>{signal=options!.signal!;return new Promise(r=>{resolve=r;});});
 const a=new AbortController(),b=new AbortController();
 const first=apiRequest('/shared',{signal:a.signal}).catch(error=>error);const second=apiRequest('/shared',{signal:b.signal});
 for(let i=0;i<15;i++)await Promise.resolve();
 expect(mockFetch).toHaveBeenCalledTimes(1);a.abort();expect(await first).toMatchObject({kind:'cancelled'});expect(signal.aborted).toBe(false);
 resolve(response({ok:true}));expect(await second).toEqual({ok:true});
});
test('cancelling every subscriber aborts the shared request',async()=>{
 let signal!:AbortSignal;mockFetch.mockImplementation((_input,options)=>{signal=options!.signal!;return new Promise(()=>{});});
 const a=new AbortController();const result=apiRequest('/cancel-all',{signal:a.signal}).catch(error=>error);
 for(let i=0;i<15;i++)await Promise.resolve();a.abort();expect(await result).toMatchObject({kind:'cancelled'});
 await Promise.resolve();expect(signal.aborted).toBe(true);
});
test('concurrent 401s coordinate refresh and never repeat a write',async()=>{
 let resolve!:(value:unknown)=>void;const pending=new Promise(r=>{resolve=r;});
 jest.mocked(supabase.auth.refreshSession).mockReturnValue(pending as never);
 mockFetch.mockImplementation(async(_input,options)=>response({},(options!.headers as Record<string,string>).Authorization==='Bearer test-access-token'?401:200));
 const first=apiRequest('/one'),second=apiRequest('/two');for(let i=0;i<20;i++)await Promise.resolve();
 expect(supabase.auth.refreshSession).toHaveBeenCalledTimes(1);
 resolve({data:{session:{...session,access_token:'new-token'}},error:null});await Promise.all([first,second]);
 mockFetch.mockClear();await expect(apiRequest('/save',{method:'POST'})).rejects.toMatchObject({status:401});expect(mockFetch).toHaveBeenCalledTimes(1);
});

test('identical paths for different sessions never share private responses',async()=>{
 const resolvers:Array<(response:Response)=>void>=[];
 mockFetch.mockImplementation(()=>new Promise(resolve=>resolvers.push(resolve)));
 const first=apiRequest('/private');for(let i=0;i<15;i++)await Promise.resolve();
 jest.mocked(supabase.auth.getSession).mockResolvedValue({data:{session:{...session,access_token:'another-user-token'}},error:null});
 const second=apiRequest('/private');for(let i=0;i<15;i++)await Promise.resolve();
 expect(mockFetch).toHaveBeenCalledTimes(2);
 resolvers[0](response({name:'first user'}));resolvers[1](response({name:'second user'}));
 expect(await first).toEqual({name:'first user'});expect(await second).toEqual({name:'second user'});
});
test('server failure on save is ambiguous and cannot automatically repeat the write',async()=>{
 mockFetch.mockResolvedValue(response({error:'internal details'},500));
 await expect(apiRequest('/save',{method:'POST'})).rejects.toMatchObject({kind:'server',uncertainWrite:true});
 expect(mockFetch).toHaveBeenCalledTimes(1);
});

test.each([200,500])('a post-write read never joins a pre-write shared flight, including an ambiguous HTTP %s write',async status=>{
 let finishOld!:(value:Response)=>void;
 mockFetch.mockImplementationOnce(()=>new Promise(resolve=>{finishOld=resolve;})).mockImplementation(async(_input,options)=>response(options?.method==='GET'?{response:'available'}:{ok:true},options?.method==='GET'?200:status));
 const before=apiRequest('/fixtures/one'),otherSubscriber=apiRequest('/fixtures/one');
 for(let i=0;i<15;i++)await Promise.resolve();expect(mockFetch).toHaveBeenCalledTimes(1);
 const write=apiRequest('/fixtures/one/availability',{method:'PUT',body:{response:'available',request_round:1}});
 if(status===200)await write;else await expect(write).rejects.toMatchObject({uncertainWrite:true});
 const after=apiRequest('/fixtures/one');for(let i=0;i<15;i++)await Promise.resolve();
 try{expect(mockFetch).toHaveBeenCalledTimes(3);}finally{finishOld(response({response:'unavailable'}));await Promise.all([before,otherSubscriber,after]);}
 expect(await after).toEqual({response:'available'});expect(await before).toEqual({response:'unavailable'});
});
