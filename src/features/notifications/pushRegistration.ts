import {getCurrentUserId} from '@/lib/supabase/currentUserId';
import {AppError} from '@/lib/network/errors';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import {Platform} from 'react-native';
import {deactivatePushDevice,registerPushDevice} from './notificationRepository';
import {withDeadline} from '@/lib/network/requests';
export type PermissionState='granted'|'denied'|'undetermined'|'unsupported';
const installationKey='otb.push.installation';
const options:SecureStore.SecureStoreOptions={keychainService:'otb.push',keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY};
export function pushProjectId(){return Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId ?? process.env.EXPO_PUBLIC_EAS_PROJECT_ID;}
export function pushSupported(){return process.env.EXPO_PUBLIC_OTB_TEST_ENV!=='1'&&(Platform.OS==='ios'||Platform.OS==='android')&&Constants.executionEnvironment!=='storeClient'&&!!pushProjectId();}
let pending:{userId:string;ask:boolean;promise:Promise<PermissionState>}|null=null;
let registrationVersion=0;
let installation:Promise<string>|null=null;
let versionQueue:Promise<unknown>=Promise.resolve();
function nextDeviceVersion(){
 const next=versionQueue.then(async()=>{const raw=await SecureStore.getItemAsync('otb.push.version',options);const previous=Number(raw);const value=Math.max(Date.now(),Number.isSafeInteger(previous)?previous+1:0);await SecureStore.setItemAsync('otb.push.version',String(value),options);return value;});
 versionQueue=next.catch(()=>{});return next;
}
async function installationId(){
 if(!installation)installation=(async()=>{const stored=await SecureStore.getItemAsync(installationKey,options);if(stored)return stored;const id=Crypto.randomUUID();await SecureStore.setItemAsync(installationKey,id,options);return id;})().catch(error=>{installation=null;throw error;});
 return installation;
}
export async function pushPermission():Promise<PermissionState>{
 if(!pushSupported())return 'unsupported';
 const state=await withDeadline(()=>Notifications.getPermissionsAsync(),10_000);
 return state.granted?'granted':state.canAskAgain?'undetermined':'denied';
}
/** Never asks permission unless invoked from the explicit settings action. */
export async function registerThisDevice(ask=false):Promise<PermissionState>{
 if(!pushSupported())return 'unsupported';
 const userId=await getCurrentUserId();
 if(pending?.userId===userId){const existing=pending;if(!ask||existing.ask)return existing.promise;return existing.promise.then(result=>result==='granted'?result:registerThisDevice(true));}
 const version=++registrationVersion;
 const promise=(async()=>{
  const deviceVersion=await nextDeviceVersion();
  if(version!==registrationVersion)throw new AppError('cancelled');
  if(!pushSupported())return 'unsupported';
  if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('fixtures',{name:'Fixtures',importance:Notifications.AndroidImportance.DEFAULT,lightColor:'#E0A27D'});
  let permission=await withDeadline(()=>Notifications.getPermissionsAsync(),10_000);
  if(!permission.granted&&ask&&permission.canAskAgain)permission=await Notifications.requestPermissionsAsync();
  if(!permission.granted){await deactivateThisDevice();return permission.canAskAgain?'undetermined':'denied';}
  const projectId=pushProjectId()!;
  const token=await withDeadline(()=>Notifications.getExpoPushTokenAsync({projectId}),15_000);
  if(version!==registrationVersion || await getCurrentUserId()!==userId)throw new AppError('cancelled');
  await registerPushDevice(await installationId(),token.data,projectId,Platform.OS,userId,deviceVersion);
  return 'granted';
 })().finally(()=>{if(pending?.promise===promise)pending=null;});
 pending={userId,ask,promise};return promise;
}
export async function deactivateThisDevice(){
 registrationVersion++;
 const id=await SecureStore.getItemAsync(installationKey,options);if(id)await deactivatePushDevice(id);
}
export function watchPush(onReceived:()=>void,onOpened:(data:unknown)=>void,onTokenChanged:()=>void){
 if(!pushSupported())return()=>{};
 let active=true;let liveResponse=false;
 Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:false,shouldSetBadge:false})});
 const received=Notifications.addNotificationReceivedListener(()=>{if(active)onReceived();});
 const response=Notifications.addNotificationResponseReceivedListener(value=>{liveResponse=true;if(active)onOpened(value.notification.request.content.data);});
 const token=Notifications.addPushTokenListener(()=>{if(active)onTokenChanged();});
 void Notifications.getLastNotificationResponseAsync().then(value=>{if(active&&!liveResponse&&value)onOpened(value.notification.request.content.data);},()=>{});
 return()=>{active=false;received.remove();response.remove();token.remove();};
}
export async function clearOpenedPush(){if(pushSupported())await Notifications.clearLastNotificationResponseAsync();}
export async function setPushBadge(count:number){if(pushSupported())await Notifications.setBadgeCountAsync(count);}
