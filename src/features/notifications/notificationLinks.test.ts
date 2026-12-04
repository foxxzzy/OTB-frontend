import {notificationIdFromPush,notificationDestination} from './notificationLinks';
import type {InboxNotification} from './types';
const id='00000000-0000-0000-0000-000000000001';
test('push data accepts an opaque notification ID and cannot supply arbitrary navigation',()=>{
 expect(notificationIdFromPush({notificationId:id,url:'javascript:evil',fixtureId:'other'})).toBe(id);
 for(const data of [null,{},'otb://', {url:'https://untrusted.example'},{notificationId:'not-a-uuid'}])expect(notificationIdFromPush(data)).toBeNull();
});
test('only the authenticated server record chooses the destination, including stale action requests',()=>{
 const notification={fixture_id:id,action:'selection',needs_action:false,can_open:true} as InboxNotification;
 expect(notificationDestination(notification)).toEqual({name:'Fixture',params:{fixtureId:id,manage:false,respond:true}});
 expect(notificationDestination({...notification,action:'captain'})).toEqual({name:'Fixture',params:{fixtureId:id,manage:true}});
 expect(notificationDestination({...notification,can_open:false})).toBeNull();expect(notificationDestination({...notification,fixture_id:null})).toBeNull();
});
