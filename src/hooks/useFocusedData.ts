import {useFocusEffect} from '@react-navigation/native';
import {useCallback,useRef,useState} from 'react';
import {AppState} from 'react-native';
import {AppError,normaliseError} from '@/lib/network/errors';
import {REQUEST_POLICY,withDeadline} from '@/lib/network/requests';
import {subscribeConnectivity} from '@/lib/network/connectivity';
import {useRequestIssue} from '@/lib/async/RequestScope';

export type FocusedDataState<T>=
 |{status:'loading'}
 |{status:'error';message:string;error?:AppError}
 |{status:'ready';data:T;refreshing?:boolean;refreshError?:AppError;updatedAt?:number};

/** Bounded reads, scoped cache, coalesced refreshes and obsolete-response protection. */
export function useFocusedData<T>(load:(signal?:AbortSignal)=>Promise<T>,errorMessage:string,refreshEveryMs?:number){
 const [stored,setStored]=useState<{load:typeof load;state:FocusedDataState<T>}>(()=>({load,state:{status:'loading'}}));
 const state=stored.load===load?stored.state:{status:'loading'} as FocusedDataState<T>;
 const current=useRef<{load:typeof load;data:T;updatedAt:number}|null>(null);
 const requestId=useRef(0);
 const pending=useRef<{load:typeof load;promise:Promise<void>;controller:AbortController}|null>(null);
 const run=useCallback((supersede=false)=>{
  if(!supersede && pending.current?.load===load && !pending.current.controller.signal.aborted)return pending.current.promise;
  pending.current?.controller.abort(new AppError('cancelled'));
  const controller=new AbortController();const id=++requestId.current;
  const cached=current.current?.load===load?current.current:null;
  setStored({load,state:cached?{status:'ready',data:cached.data,updatedAt:cached.updatedAt,refreshing:true}:{status:'loading'}});
  const promise=(async()=>{
   try{
    const data=await withDeadline(signal=>load(signal),REQUEST_POLICY.readDeadlineMs,controller.signal);
    if(id!==requestId.current)return;
    const updatedAt=Date.now();current.current={load,data,updatedAt};
    setStored({load,state:{status:'ready',data,updatedAt,refreshing:false}});
   }catch(failure){
    if(id!==requestId.current)return;
    const error=normaliseError(failure,errorMessage);
    if(error.kind==='cancelled'){
     setStored({load,state:cached?{status:'ready',data:cached.data,updatedAt:cached.updatedAt,refreshing:false}:{status:'error',message:error.message,error}});
     return;
    }
    setStored({load,state:cached?{status:'ready',data:cached.data,updatedAt:cached.updatedAt,refreshing:false,refreshError:error}
     :{status:'error',message:error.message,error}});
   }finally{if(pending.current?.controller===controller)pending.current=null;}
  })();
  pending.current={load,promise,controller};
  return promise;
 },[load,errorMessage]);
 const reload=useCallback(()=>run(),[run]);
 // A read started before a committed write must not satisfy its refresh.
 const reloadAfterMutation=useCallback(()=>run(true),[run]);
 useRequestIssue(state,reload);
 useFocusEffect(useCallback(()=>{
  void reload();
  const reconnect=subscribeConnectivity(status=>{if(status==='online')void reload();});
  const timer=refreshEveryMs?setInterval(()=>{
   if(!pending.current && AppState.currentState!=='background' && AppState.currentState!=='inactive')void reload();
  },refreshEveryMs):null;
  return()=>{if(timer)clearInterval(timer);reconnect();requestId.current++;pending.current?.controller.abort(new AppError('cancelled'));pending.current=null;};
 },[reload,refreshEveryMs]));
 return {state,reload,reloadAfterMutation};
}
