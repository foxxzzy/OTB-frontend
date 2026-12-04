import {AppError,normaliseError} from './errors';
import {requestTask,retryAfter} from './requests';

/** The SDK's own DB retries are disabled; this is its only transport policy. */
export const supabaseFetch:typeof fetch=async(input,init)=>{
 const method=init?.method ?? (typeof Request!=='undefined' && input instanceof Request?input.method:'GET');
 const url=typeof input==='string'?input:typeof Request!=='undefined' && input instanceof Request?input.url:input.toString();
 const source=new URL(url).origin;
 const auth=url.includes('/auth/v1/');
 try{return await requestTask(async signal=>{
  const response=await fetch(input,{...init,signal});
  // Consume inside the deadline so a stalled body cannot leave SDK reads hung.
  const bytes=await response.arrayBuffer();
  const buffered=new Response(response.status===204||response.status===205||method==='HEAD'?null:bytes,{status:response.status,statusText:response.statusText,headers:response.headers});
  if(response.status>=500 || response.status===429){
   const error=new AppError(response.status===429?'rate_limit':'server',undefined,{status:response.status,source,retryAfterMs:retryAfter(response.headers.get('Retry-After'))});
   throw Object.assign(error,{response:buffered});
  }
  return buffered;
 },{method,signal:init?.signal ?? (typeof Request!=='undefined' && input instanceof Request?input.signal:undefined),source});}
 catch(failure){
  const error=normaliseError(failure);
  if(auth){
   if('response' in error && error.response instanceof Response)return error.response;
   throw error;
  }
  // PostgREST otherwise flattens thrown fetch errors and loses their type.
  return new Response(JSON.stringify({code:`OTB_${error.kind.toUpperCase()}`,message:error.message,details:null,hint:error.uncertainWrite?'OTB_WRITE_OUTCOME_UNKNOWN':null}),
   {status:error.status ?? (error.kind==='cancelled'?499:error.kind==='timeout'?504:503),headers:{'Content-Type':'application/json'}});
 }
};
