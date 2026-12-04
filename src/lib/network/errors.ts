import {connectivity} from './connectivity';
export type ErrorKind='offline'|'connection'|'timeout'|'server'|'auth'|'permission'|'validation'|'not_found'|'rate_limit'|'unexpected'|'cancelled';
export const ERROR_MESSAGES:Record<ErrorKind,string>={
 offline:'You’re offline. Some information may be out of date.',
 connection:'Can’t connect to the server right now.',timeout:'This is taking longer than expected. Please try again.',
 server:'The service is temporarily unavailable.',auth:'Please sign in again.',permission:'You don’t have permission to do this.',
 validation:'Check the details and try again.',not_found:'This is no longer available.',rate_limit:'Too many requests. Please wait a moment.',
 unexpected:'Something went wrong. Please try again.',cancelled:'Request cancelled.',
};
export class AppError extends Error {
 readonly kind:ErrorKind;readonly status:number|undefined;readonly source:string|undefined;
 readonly retryable:boolean;readonly retryAfterMs:number|undefined;readonly uncertainWrite:boolean;
 constructor(kind:ErrorKind,message=ERROR_MESSAGES[kind],options:{cause?:unknown;status?:number;source?:string;retryAfterMs?:number;uncertainWrite?:boolean}={}){
  super(message,{cause:options.cause});this.name='AppError';this.kind=kind;this.status=options.status;this.source=options.source;
  this.retryAfterMs=options.retryAfterMs;this.uncertainWrite=options.uncertainWrite ?? false;
  this.retryable=['connection','timeout','server','rate_limit','unexpected'].includes(kind);
 }
}
export function statusKind(status:number):ErrorKind {
 return status===401?'auth':status===403?'permission':status===404?'not_found':status===429?'rate_limit'
  :status>=500?'server':status>=400?'validation':'unexpected';
}
export function normaliseError(error:unknown,fallback=ERROR_MESSAGES.unexpected):AppError {
 if(error instanceof AppError)return error;
 if(error && typeof error==='object' && 'cause' in error && error.cause instanceof AppError)return error.cause;
 if(error && typeof error==='object' && 'status' in error && typeof error.status==='number'){
  if(error.status>0)return new AppError(statusKind(error.status),undefined,{cause:error,status:error.status});
  if('name' in error && error.name==='AuthRetryableFetchError')return new AppError(connectivity()==='offline'?'offline':'connection',undefined,{cause:error});
 }
 if(error instanceof Error && error.name==='AbortError')return new AppError('cancelled',undefined,{cause:error});
 return new AppError(error instanceof TypeError?(connectivity()==='offline'?'offline':'connection'):'unexpected',error instanceof TypeError?undefined:fallback,{cause:error});
}
export function isConnectionError(error:AppError){return ['offline','connection','timeout','server','rate_limit'].includes(error.kind);}
// The BFF and direct database reads can fail together during one outage.
// Keep their diagnostics separate, but give the screen a single recovery action.
export function failureGroup(error:AppError){return error.kind==='rate_limit'?`rate_limit:${error.source ?? 'services'}`:'availability';}
