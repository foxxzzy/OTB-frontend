import {AppError,normaliseError} from './errors';
import {connectivity} from './connectivity';

export const REQUEST_POLICY={readAttemptMs:10_000,writeAttemptMs:15_000,readDeadlineMs:20_000,retries:1,backoffMs:250,jitterMs:150} as const;
export function withQuerySignal<T>(query:T,signal?:AbortSignal):T {
 if(signal){if(signal.aborted)throw abortError(signal);(query as {abortSignal:(signal:AbortSignal)=>unknown}).abortSignal(signal);}
 return query;
}
export function abortError(signal:AbortSignal):AppError{return signal.reason instanceof AppError?signal.reason:new AppError('cancelled');}

/** Abort the actual fetch AND settle callers even if a platform ignores abort. */
export function abortable<T>(promise:PromiseLike<T>,signal:AbortSignal):Promise<T>{
 return new Promise((resolve,reject)=>{
  const abort=()=>{cleanup();reject(abortError(signal));};
  const cleanup=()=>signal.removeEventListener('abort',abort);
  if(signal.aborted){Promise.resolve(promise).catch(()=>{});abort();return;}
  signal.addEventListener('abort',abort,{once:true});
  Promise.resolve(promise).then(value=>{cleanup();resolve(value);},error=>{cleanup();reject(error);});
 });
}
export async function withDeadline<T>(work:(signal:AbortSignal)=>PromiseLike<T>,timeoutMs:number,parent?:AbortSignal):Promise<T>{
 const controller=new AbortController();
 const cancel=()=>controller.abort(parent?abortError(parent):new AppError('cancelled'));
 if(parent?.aborted)cancel();else parent?.addEventListener('abort',cancel,{once:true});
 const timer=setTimeout(()=>controller.abort(new AppError('timeout')),Math.max(0,timeoutMs));
 try{
  if(controller.signal.aborted)throw abortError(controller.signal);
  return await abortable(Promise.resolve().then(()=>{if(controller.signal.aborted)throw abortError(controller.signal);return work(controller.signal);}),controller.signal);
 }finally{clearTimeout(timer);parent?.removeEventListener('abort',cancel);}
}
function delay(ms:number,signal:AbortSignal){
 return new Promise<void>((resolve,reject)=>{
  if(signal.aborted){reject(abortError(signal));return;}
  const cancel=()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel);reject(abortError(signal));};
  const timer=setTimeout(()=>{signal.removeEventListener('abort',cancel);resolve();},ms);
  signal.addEventListener('abort',cancel,{once:true});
 });
}
export function retryAfter(value:string|null,now=Date.now()):number|undefined{
 if(!value)return undefined;
 const seconds=Number(value);const ms=Number.isFinite(seconds)?seconds*1000:Date.parse(value)-now;
 return Number.isFinite(ms)?Math.max(0,ms):undefined;
}
export async function requestTask<T>(work:(signal:AbortSignal,attempt:number)=>Promise<T>,options:{method?:string;timeoutMs?:number;overallTimeoutMs?:number;signal?:AbortSignal;source?:string;retry?:boolean}={}):Promise<T>{
 const read=['GET','HEAD'].includes(options.method ?? 'GET');
 const attemptMs=options.timeoutMs ?? (read?REQUEST_POLICY.readAttemptMs:REQUEST_POLICY.writeAttemptMs);
 const deadline=options.overallTimeoutMs ?? (read?REQUEST_POLICY.readDeadlineMs:attemptMs);
 const started=Date.now();
 try{return await withDeadline(async signal=>{
  for(let attempt=0;;attempt++){
   if(connectivity()==='offline')throw new AppError('offline');
   try{return await withDeadline(child=>work(child,attempt),Math.min(attemptMs,Math.max(0,deadline-(Date.now()-started))),signal);}
   catch(failure){
    const error=normaliseError(failure);
    if(signal.aborted)throw abortError(signal);
    const wait=error.retryAfterMs ?? REQUEST_POLICY.backoffMs*2**attempt+Math.random()*REQUEST_POLICY.jitterMs;
    const transient=(['timeout','connection'].includes(error.kind) || error.kind==='server' && (error.status===undefined || [500,502,503,504].includes(error.status))) || error.kind==='rate_limit' && error.retryAfterMs!==undefined;
    if(!read || options.retry===false || attempt>=REQUEST_POLICY.retries || !transient || wait>=deadline-(Date.now()-started))throw error;
    await delay(wait,signal);
   }
  }
 },deadline,options.signal);}catch(failure){
  const error=normaliseError(failure);
  Object.assign(error,{source:options.source ?? error.source,uncertainWrite:!read && ['timeout','connection','server'].includes(error.kind)});
  if(error.uncertainWrite)error.message='We couldn’t confirm whether this saved. Reload before trying again.';
  throw error;
 }
}
