import {createContext,useContext,useEffect,useId,useMemo} from 'react';
import {normaliseError,type AppError} from '@/lib/network/errors';
export type RequestState={status:string;message?:string;error?:AppError;refreshError?:AppError;refreshing?:boolean};
export type RequestFeedback={state:RequestState;reload:()=>Promise<unknown>|void};
export type RequestIssue={id:string;error:AppError;retry:()=>Promise<unknown>|void;hasData:boolean};
export const RequestScope=createContext<{report:(issue:RequestIssue)=>void;remove:(id:string)=>void;issues:RequestIssue[]}|null>(null);
export function useRequestIssue(state:RequestState,retry:()=>Promise<unknown>|void){
 const scope=useContext(RequestScope);const id=useId();
 const error=useMemo(()=>state.status==='error'?state.error ?? normaliseError(null,state.message):state.refreshError,
  [state.status,state.error,state.message,state.refreshError]);
 const report=scope?.report,remove=scope?.remove;
 useEffect(()=>{
  if(error && error.kind!=='cancelled')report?.({id,error,retry,hasData:state.status==='ready'});else remove?.(id);
  return()=>remove?.(id);
 },[id,error,retry,state.status,report,remove]);
 return {error,scope};
}
