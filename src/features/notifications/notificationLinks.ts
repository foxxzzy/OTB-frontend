import type {InboxNotification} from './types';
export function notificationIdFromPush(data:unknown):string|null {
 if(!data||typeof data!=='object'||!('notificationId' in data)||typeof data.notificationId!=='string')return null;
 return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.notificationId)?data.notificationId:null;
}
/** Push data supplies only an opaque inbox ID. Routes are derived from an owned server record. */
export function notificationDestination(notification:InboxNotification){
 return notification.fixture_id && notification.can_open!==false?{name:'Fixture' as const,params:{fixtureId:notification.fixture_id,manage:notification.action==='captain',...(notification.action==='captain'?{}:{respond:true})}}:null;
}
