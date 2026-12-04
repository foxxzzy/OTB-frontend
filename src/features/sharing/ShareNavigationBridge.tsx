import {useEffect,useRef,useState} from 'react';
import * as Linking from 'expo-linking';
import type {NavigationContainerRefWithCurrent} from '@react-navigation/native';
import type {RootStackParamList} from '@/app/navigation/routes';
import {useAuth} from '@/features/auth/useAuth';
import {clearShareLink,pendingShareLink,receiveShareLink,subscribeShareLinks} from './shareLinks';
/** Keep only the opaque publication ID while normal login/onboarding completes. */
export function ShareNavigationBridge({navigation,ready,epoch}:{navigation:NavigationContainerRefWithCurrent<RootStackParamList>;ready:boolean;epoch:number}){
 const {state:auth}=useAuth();const [pending,setPending]=useState(pendingShareLink);const prompted=useRef<string|null>(null);
 useEffect(()=>subscribeShareLinks(setPending),[]);
 useEffect(()=>{let active=true;void Linking.getInitialURL().then(url=>{if(active&&url)receiveShareLink(url);});return()=>{active=false;};},[]);
 useEffect(()=>{
  if(!pending||!ready||!navigation.isReady())return;
  const routes=navigation.getRootState()?.routeNames??[];
  if(auth.status==='signedOut'&&routes.includes('SignIn')){if(prompted.current!==pending){prompted.current=pending;navigation.navigate('SignIn');}return;}
  if(auth.status!=='signedIn'||!routes.includes('SharedGame'))return;
  const current=navigation.getCurrentRoute();clearShareLink(pending);
  if(current?.name==='SharedGame'&&(current.params as RootStackParamList['SharedGame'])?.shareId===pending)return;
  navigation.navigate('SharedGame',{shareId:pending});
 },[pending,ready,epoch,navigation,auth.status]);
 return null;
}
