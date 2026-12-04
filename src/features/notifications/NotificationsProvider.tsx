import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {AppState} from 'react-native';
import {useAuth} from '@/features/auth/useAuth';
import {beforeSignOut} from '@/features/auth/signOutHooks';
import {subscribeConnectivity} from '@/lib/network/connectivity';
import {listNotifications,getNotificationPreferences} from './notificationRepository';
import {deactivateThisDevice,registerThisDevice,setPushBadge,watchPush} from './pushRegistration';
import {notificationIdFromPush} from './notificationLinks';
interface NotificationContextValue {unread:number|null;revision:number;pendingId:string|null;open:(id:string)=>void;clearPending:(id?:string)=>void;refresh:()=>Promise<void>;changed:()=>void;counts:(unread:number,asOf:string)=>void}
const NotificationContext=createContext<NotificationContextValue|null>(null);
export function NotificationsProvider({children}:{children:ReactNode}){
 const {state:auth}=useAuth();const userId=auth.status==='signedIn'?auth.user.id:null;
 const [summary,setSummary]=useState<{userId:string;unread:number}|null>(null);
 const [revision,setRevision]=useState(0);const [pendingId,setPendingId]=useState<string|null>(null);
 const current=useRef(userId);current.current=userId;
 const latestSummary=useRef<{userId:string;at:number}|null>(null);
 const publish=useCallback((owner:string,unread:number,asOf:string)=>{
  if(current.current!==owner)return;const at=Date.parse(asOf);
  if(latestSummary.current?.userId===owner&&latestSummary.current.at>at)return;
  latestSummary.current={userId:owner,at};setSummary({userId:owner,unread});void setPushBadge(unread).catch(()=>{});
 },[]);
 const pending=useRef<Promise<void>|null>(null);const controller=useRef<AbortController|null>(null);
 const refresh=useCallback(()=>{
  if(!userId)return Promise.resolve();if(pending.current)return pending.current;
  const abort=new AbortController();controller.current=abort;
  const job=(async()=>{try{const page=await listNotifications(abort.signal,undefined,1);if(current.current===userId&&!abort.signal.aborted){publish(userId,page.unread_count,page.as_of);}}catch{/* Inbox owns actionable failures; optional badge keeps its last known count. */}
   finally{if(controller.current===abort){pending.current=null;controller.current=null;}}})();pending.current=job;return job;
 },[userId,publish]);
 const changed=useCallback(()=>{setRevision(value=>value+1);controller.current?.abort();controller.current=null;pending.current=null;void refresh();},[refresh]);
 const counts=useCallback((unread:number,asOf:string)=>{if(userId)publish(userId,unread,asOf);},[userId,publish]);
 useEffect(()=>{
  if(!userId)return;let active=true;
  const registration=async()=>{try{const prefs=await getNotificationPreferences();if(active&&current.current===userId){if(prefs.push_enabled)await registerThisDevice(false);else await deactivateThisDevice();}}catch{/* The settings screen exposes registration errors and retry. */}};
  void refresh();void registration();
  const removeLogout=beforeSignOut(async()=>{try{await deactivateThisDevice();}finally{await setPushBadge(0);}});
  const app=AppState.addEventListener('change',state=>{if(state==='active'){void refresh();void registration();}});
  const online=subscribeConnectivity(state=>{if(state==='online'){void refresh();void registration();}});
  const timer=setInterval(()=>{if(AppState.currentState==='active')void refresh();},60_000);
  return()=>{active=false;controller.current?.abort();controller.current=null;pending.current=null;removeLogout();app.remove();online();clearInterval(timer);};
 },[userId,refresh]);
 useEffect(()=>watchPush(changed,data=>{const id=notificationIdFromPush(data);if(id)setPendingId(id);},()=>{if(current.current)void getNotificationPreferences().then(p=>p.push_enabled?registerThisDevice(false):undefined).catch(()=>{});}),[changed]);
 const clearPending=useCallback((id?:string)=>setPendingId(current=>!id||current===id?null:current),[]);
 const value=useMemo(()=>({unread:summary?.userId===userId?summary.unread:null,revision,pendingId,open:setPendingId,clearPending,refresh,changed,counts}),[summary,userId,revision,pendingId,refresh,changed,counts,clearPending]);
 return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
export function useNotifications(){const value=useContext(NotificationContext);if(!value)throw new Error('NotificationsProvider missing');return value;}
