import {apiRequest} from '@/lib/api/client';
import type {InboxNotification,NotificationPage,NotificationPreferences} from './types';
export function listNotifications(signal?:AbortSignal,before?:{created_at:string;id:string},limit=30){
 const params=new URLSearchParams({limit:String(limit)});if(before){params.set('before',before.created_at);params.set('before_id',before.id);}
 return apiRequest<NotificationPage>(`/me/notifications?${params}`,{signal});
}
export const getNotification=(id:string,signal?:AbortSignal)=>apiRequest<InboxNotification>(`/me/notifications/${encodeURIComponent(id)}`,{signal});
export const markNotificationRead=(id:string)=>apiRequest<void>(`/me/notifications/${encodeURIComponent(id)}/read`,{method:'PUT'});
export const markAllNotificationsRead=(through:string)=>apiRequest<void>('/me/notifications/read-all',{method:'POST',body:{through}});
export const getNotificationPreferences=(signal?:AbortSignal)=>apiRequest<NotificationPreferences>('/me/notification-preferences',{signal});
export const saveNotificationPreferences=(values:Partial<NotificationPreferences>)=>apiRequest<NotificationPreferences>('/me/notification-preferences',{method:'PUT',body:values});
export const registerPushDevice=(id:string,token:string,projectId:string,platform:string,userId:string,registrationVersion:number)=>apiRequest<void>(`/me/push-devices/${encodeURIComponent(id)}`,{method:'PUT',body:{expo_token:token,project_id:projectId,platform,expected_user_id:userId,registration_version:registrationVersion}});
export const deactivatePushDevice=(id:string)=>apiRequest<void>(`/me/push-devices/${encodeURIComponent(id)}`,{method:'DELETE',timeoutMs:2000,overallTimeoutMs:2000});
