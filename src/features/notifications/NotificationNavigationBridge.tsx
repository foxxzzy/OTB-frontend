import {useEffect,useRef} from 'react';
import type {NavigationContainerRefWithCurrent} from '@react-navigation/native';
import type {RootStackParamList} from '@/app/navigation/routes';
import {useAuth} from '@/features/auth/useAuth';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {useNotifications} from './NotificationsProvider';
import {getNotification,markNotificationRead} from './notificationRepository';
import {notificationDestination} from './notificationLinks';
import {clearOpenedPush} from './pushRegistration';
import {normaliseError} from '@/lib/network/errors';
export function NotificationNavigationBridge({navigation,ready,epoch}:{navigation:NavigationContainerRefWithCurrent<RootStackParamList>;ready:boolean;epoch:number}){
 const {state:auth}=useAuth();const {pendingId,clearPending,changed}=useNotifications();const toast=useToast();
 const promptedSignIn=useRef<string|null>(null);
 const userId=auth.status==='signedIn'?auth.user.id:null;
 useEffect(()=>{
  if(!ready||!pendingId||!navigation.isReady())return;
  const routes=navigation.getRootState()?.routeNames ?? [];
  if(!userId){if(auth.status==='signedOut'&&routes.includes('SignIn')&&promptedSignIn.current!==pendingId){promptedSignIn.current=pendingId;if(navigation.getCurrentRoute()?.name!=='SignIn')navigation.navigate('SignIn');}return;}
  // Profile setup and password recovery must finish through their normal flows first.
  if(!routes.includes('Notifications')||!routes.includes('Fixture'))return;
  const controller=new AbortController();let active=true;
  void (async()=>{
   try{
    const notification=await getNotification(pendingId,controller.signal);
    try{await markNotificationRead(notification.id);}catch{/* Opening still works; inbox can retry marking read. */}
    if(!active)return;
    const destination=notificationDestination(notification);clearPending(pendingId);void clearOpenedPush().catch(()=>{});changed();
    if(destination)navigation.navigate(destination.name,destination.params);
    else {navigation.navigate('Notifications');toast('This fixture is no longer available.');}
   }catch(error){
    if(!active)return;const failure=normaliseError(error);if(failure.kind==='cancelled')return;
    clearPending(pendingId);void clearOpenedPush().catch(()=>{});
    navigation.navigate('Notifications');toast(failure.kind==='not_found'||failure.kind==='permission'?'This notification is no longer available.':failure.message);
   }
  })();
  return()=>{active=false;controller.abort();};
 },[pendingId,userId,auth.status,ready,epoch,navigation,clearPending,changed,toast]);
 return null;
}
