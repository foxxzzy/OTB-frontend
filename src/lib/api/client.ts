import { supabase } from '@/lib/supabase/client';
import { DataAccessError } from '@/lib/supabase/dataErrors';
import {AppError,normaliseError,statusKind} from '@/lib/network/errors';
import {abortable,requestTask,REQUEST_POLICY,retryAfter,withDeadline} from '@/lib/network/requests';

export class ApiError extends DataAccessError {
 constructor(public readonly status:number,message:string,options:{retryAfterMs?:number;source?:string;cause?:unknown}={}){
  super(message,{kind:statusKind(status),status,source:options.source,cause:options.cause});
  this.name='ApiError';Object.assign(this,{retryAfterMs:options.retryAfterMs});
 }
}
type ApiOptions={method?:'GET'|'POST'|'PATCH'|'PUT'|'DELETE';body?:unknown;timeoutMs?:number;overallTimeoutMs?:number;signal?:AbortSignal;expectedUserId?:string};
let refreshing:ReturnType<typeof supabase.auth.refreshSession>|null=null;
async function refreshSession(){
 if(!refreshing)refreshing=supabase.auth.refreshSession().finally(()=>{refreshing=null;});
 return refreshing;
}
type Flight={controller:AbortController;promise:Promise<unknown>;subscribers:number;done:boolean};
const flights=new Map<string,Flight>();
let readRevision=0;
async function sharedRead<T>(key:string,signal:AbortSignal,load:(signal:AbortSignal)=>Promise<T>):Promise<T>{
 let flight=flights.get(key);
 if(!flight || flight.controller.signal.aborted){
  const controller=new AbortController();
  flight={controller,promise:Promise.resolve().then(()=>load(controller.signal)),subscribers:0,done:false};
  flights.set(key,flight);const current=flight;
  void current.promise.finally(()=>{current.done=true;if(flights.get(key)===current)flights.delete(key);}).catch(()=>{});
 }
 flight.subscribers++;
 try{return await abortable(flight.promise as Promise<T>,signal);}
 finally{if(--flight.subscribers===0 && !flight.done)flight.controller.abort(new AppError('cancelled'));}
}

export async function apiRequest<ResponseBody>(path:string,options:ApiOptions={}):Promise<ResponseBody>{
 const baseUrl=process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/,'');
 if(!baseUrl)throw new DataAccessError('App services are unavailable. Please try again later.');
 let url:URL;
 try{url=new URL(baseUrl);}catch{throw new DataAccessError('The app server address is invalid.');}
 if(url.username||url.password||url.search||url.hash||(url.protocol!=='https:'&&!(__DEV__&&url.protocol==='http:')))throw new DataAccessError('A secure HTTPS app server is required.');
 const method=options.method ?? 'GET';const read=method==='GET';
 const revision=readRevision;
 const deadline=options.overallTimeoutMs ?? (read?REQUEST_POLICY.readDeadlineMs:options.timeoutMs ?? REQUEST_POLICY.writeAttemptMs);
 const started=Date.now();
 return withDeadline(async signal=>{
  const {data,error}=await abortable(supabase.auth.getSession(),signal);
  if(error)throw normaliseError(error);
  if(!data.session)throw new ApiError(401,'Please sign in again.');
  if(options.expectedUserId&&data.session.user.id!==options.expectedUserId)throw new AppError('cancelled');
  const token=data.session.access_token;
  const load=async(networkSignal:AbortSignal)=>{
   let accessToken=token;let refreshed=false;
   return requestTask<ResponseBody>(async attemptSignal=>{
    const response=await fetch(`${baseUrl}/api${path}`,{
     method,headers:{Authorization:`Bearer ${accessToken}`,Accept:'application/json',...(options.body===undefined?{}:{'Content-Type':'application/json'})},
     ...(options.body===undefined?{}:{body:JSON.stringify(options.body)}),signal:attemptSignal,
    });
    if(response.status===401 && read && !refreshed){
     refreshed=true;const result=await abortable(refreshSession(),attemptSignal);
     if(result.error)throw normaliseError(result.error);
     if(!result.data.session)throw new ApiError(401,'Please sign in again.');
     if(options.expectedUserId&&result.data.session.user.id!==options.expectedUserId)throw new AppError('cancelled');
     accessToken=result.data.session.access_token;
     const retried=await fetch(`${baseUrl}/api${path}`,{method,headers:{Authorization:`Bearer ${accessToken}`,Accept:'application/json'},signal:attemptSignal});
     return parse<ResponseBody>(retried);
    }
    return parse<ResponseBody>(response);
   },{method,timeoutMs:options.timeoutMs,overallTimeoutMs:Math.max(1,deadline-(Date.now()-started)),signal:networkSignal,source:url.origin});
  };
  return read?sharedRead(`${revision}:${token}:${baseUrl}:${path}:${options.timeoutMs ?? 0}:${deadline}`,signal,load):load(signal);
 },deadline,options.signal).catch(failure=>{
  const error=normaliseError(failure);
  if(!read && ['timeout','connection','server'].includes(error.kind)){Object.assign(error,{uncertainWrite:true});error.message='We couldn’t confirm whether this saved. Reload before trying again.';}
  throw error;
 }).finally(()=>{
  // A write may have committed even if its response failed. Later reads must
  // not join a request started before it, including other active subscribers.
  if(!read)readRevision++;
 });
}
async function parse<T>(response:Response):Promise<T>{
 if(response.status===204 && response.ok)return undefined as T;
 let body:unknown;
 try{body=await response.json();}catch(error){if(response.ok)throw new AppError('server','The server returned an unreadable response.',{cause:error});}
 if(!response.ok){
  const supplied=typeof body==='object' && body!==null && 'error' in body && typeof body.error==='string'?body.error:null;
  const kind=statusKind(response.status);
  const message=kind==='validation' && supplied?supplied:new AppError(kind).message;
  throw new ApiError(response.status,message,{cause:body,retryAfterMs:retryAfter(response.headers?.get('Retry-After') ?? null)});
 }
 return body as T;
}
