import {AppError} from './errors';
import {requestTask,withDeadline,retryAfter} from './requests';
import {setConnectivity,subscribeConnectivity} from './connectivity';

beforeEach(()=>{jest.useFakeTimers();setConnectivity('unknown');});
afterEach(()=>{expect(jest.getTimerCount()).toBe(0);jest.useRealTimers();});

test('success and genuinely empty data are returned unchanged',async()=>{
 expect(await requestTask(async()=>[])).toEqual([]);
 expect(await requestTask(async()=>undefined)).toBeUndefined();
});
test('a broken platform that ignores abort still settles within the overall deadline',async()=>{
 const signals:AbortSignal[]=[];
 const work=jest.fn((signal:AbortSignal)=>{signals.push(signal);return new Promise<never>(()=>{});});
 const result=requestTask(work).catch(error=>error);
 await jest.advanceTimersByTimeAsync(20_000);
 expect(await result).toMatchObject({kind:'timeout'});
 expect(work).toHaveBeenCalledTimes(2);
 expect(signals.every(signal=>signal.aborted)).toBe(true);
});
test('a transient failure is retried once with bounded backoff',async()=>{
 const work=jest.fn().mockRejectedValueOnce(new TypeError('network')).mockResolvedValue('fresh');
 const result=requestTask(work);
 await jest.advanceTimersByTimeAsync(500);
 expect(await result).toBe('fresh');expect(work).toHaveBeenCalledTimes(2);
});
test.each([500,502,503,504])('persistent HTTP %s is sent at most twice',async(status)=>{
 const work=jest.fn().mockRejectedValue(new AppError('server',undefined,{status}));
 const result=requestTask(work).catch(error=>error);
 await jest.advanceTimersByTimeAsync(500);
 expect(await result).toMatchObject({kind:'server',status});expect(work).toHaveBeenCalledTimes(2);
});
test.each(['validation','auth','permission','not_found'] as const)('%s is never automatically retried',async(kind)=>{
 const work=jest.fn().mockRejectedValue(new AppError(kind));
 await expect(requestTask(work)).rejects.toMatchObject({kind});expect(work).toHaveBeenCalledTimes(1);
});
test('429 respects Retry-After and refuses a delay beyond the remaining deadline',async()=>{
 const work=jest.fn().mockRejectedValueOnce(new AppError('rate_limit',undefined,{retryAfterMs:1000})).mockResolvedValue('ok');
 const result=requestTask(work);await jest.advanceTimersByTimeAsync(999);expect(work).toHaveBeenCalledTimes(1);
 await jest.advanceTimersByTimeAsync(1);expect(await result).toBe('ok');
 const tooLong=jest.fn().mockRejectedValue(new AppError('rate_limit',undefined,{retryAfterMs:21_000}));
 await expect(requestTask(tooLong)).rejects.toMatchObject({kind:'rate_limit'});expect(tooLong).toHaveBeenCalledTimes(1);
 expect(retryAfter('2')).toBe(2000);expect(retryAfter('bad')).toBeUndefined();
});
test.each(['POST','PATCH','PUT','DELETE'])('%s ambiguous failures cannot replay a mutation',async(method)=>{
 const work=jest.fn().mockRejectedValue(new TypeError('connection reset'));
 await expect(requestTask(work,{method})).rejects.toMatchObject({kind:'connection',uncertainWrite:true});
 expect(work).toHaveBeenCalledTimes(1);
});
test('a write aborts after 15 seconds, without a retry',async()=>{
 let signal!:AbortSignal;const work=jest.fn((s:AbortSignal)=>{signal=s;return new Promise<never>(()=>{});});
 const result=requestTask(work,{method:'POST'}).catch(error=>error);
 await jest.advanceTimersByTimeAsync(15_000);
 expect(await result).toMatchObject({kind:'timeout',uncertainWrite:true});expect(signal.aborted).toBe(true);expect(work).toHaveBeenCalledTimes(1);
});
test('navigation cancellation aborts the fetch and stops retry backoff',async()=>{
 const controller=new AbortController();let signal!:AbortSignal;
 const work=jest.fn((s:AbortSignal)=>{signal=s;return new Promise<never>(()=>{});});
 const result=requestTask(work,{signal:controller.signal}).catch(error=>error);
 await jest.advanceTimersByTimeAsync(1);controller.abort();
 expect(await result).toMatchObject({kind:'cancelled'});expect(signal.aborted).toBe(true);
 const delayController=new AbortController();const transient=jest.fn().mockRejectedValue(new TypeError());
 const delayed=requestTask(transient,{signal:delayController.signal}).catch(error=>error);
 await jest.advanceTimersByTimeAsync(1);delayController.abort();
 expect(await delayed).toMatchObject({kind:'cancelled'});expect(transient).toHaveBeenCalledTimes(1);
});
test('timeouts include body processing and remove parent listeners',async()=>{
 const controller=new AbortController();const remove=jest.spyOn(controller.signal,'removeEventListener');
 const result=withDeadline(async()=>new Promise<never>(()=>{}),10,controller.signal).catch(error=>error);
 await jest.advanceTimersByTimeAsync(10);expect(await result).toMatchObject({kind:'timeout'});expect(remove).toHaveBeenCalled();
});
test('explicit offline state prevents a request; reconnect emits once and permits reads',async()=>{
 const listener=jest.fn();const stop=subscribeConnectivity(listener);const work=jest.fn().mockResolvedValue('online');
 setConnectivity('offline');await expect(requestTask(work)).rejects.toMatchObject({kind:'offline'});expect(work).not.toHaveBeenCalled();
 setConnectivity('online');setConnectivity('online');expect(await requestTask(work)).toBe('online');
 expect(listener.mock.calls).toEqual([['offline'],['online']]);stop();setConnectivity('unknown');expect(listener).toHaveBeenCalledTimes(2);
});
