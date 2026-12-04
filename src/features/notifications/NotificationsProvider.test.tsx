import {useAuth} from '@/features/auth/useAuth';
import {NotificationsProvider,useNotifications} from './NotificationsProvider';
import {listNotifications,getNotificationPreferences} from './notificationRepository';
import {watchPush,registerThisDevice,deactivateThisDevice} from './pushRegistration';
import {runBeforeSignOut} from '@/features/auth/signOutHooks';
jest.mock('@/features/auth/useAuth',()=>({useAuth:jest.fn()}));
jest.mock('./notificationRepository',()=>({listNotifications:jest.fn(),getNotificationPreferences:jest.fn()}));
jest.mock('./pushRegistration',()=>({registerThisDevice:jest.fn(),deactivateThisDevice:jest.fn(),setPushBadge:jest.fn(async()=>{}),watchPush:jest.fn(()=>()=>{})}));
const {create,act}=jest.requireActual('react-test-renderer');
let tree:ReturnType<typeof create>;let current:ReturnType<typeof useNotifications>;
function Capture(){current=useNotifications();return <>Usable app</>;}
const render=()=> <NotificationsProvider><Capture/></NotificationsProvider>;
beforeEach(()=>{jest.clearAllMocks();jest.useFakeTimers();jest.spyOn(console,'error').mockImplementation(()=>{});
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:'first'}}} as never);
 jest.mocked(listNotifications).mockResolvedValue({notifications:[],unread_count:7,action_count:1,as_of:'2030-01-01'});
 jest.mocked(getNotificationPreferences).mockResolvedValue({push_enabled:false,requests_enabled:true,reminders_enabled:true});});
afterEach(async()=>{await act(()=>tree?.unmount());await jest.advanceTimersByTimeAsync(0);expect(jest.getTimerCount()).toBe(0);jest.restoreAllMocks();jest.useRealTimers();});
test('badge loads independently of push preferences and never asks permission automatically',async()=>{
 await act(()=>{tree=create(render());});expect(current.unread).toBe(7);expect(registerThisDevice).not.toHaveBeenCalled();expect(deactivateThisDevice).toHaveBeenCalled();
 await runBeforeSignOut();expect(deactivateThisDevice).toHaveBeenCalledTimes(2);
});
test('an optional badge failure cannot block the app or pretend to be a verified zero',async()=>{
 jest.mocked(listNotifications).mockRejectedValue(new Error('outage'));await act(()=>{tree=create(render());});
 expect(current.unread).toBeNull();expect(JSON.stringify(tree.toJSON())).toContain('Usable app');
});
test('new accounts cannot see a previous account unread count while their request is loading',async()=>{
 await act(()=>{tree=create(render());});expect(current.unread).toBe(7);
 let resolve!:(value:unknown)=>void;jest.mocked(listNotifications).mockReturnValue(new Promise(r=>{resolve=value=>r(value as never);}));
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:'second'}}} as never);
 await act(()=>tree.update(render()));expect(current.unread).toBeNull();
 await act(async()=>resolve({notifications:[],unread_count:2,action_count:0,as_of:'2030-01-01'}));expect(current.unread).toBe(2);
});
test('push opens are validated and clearing an older response cannot discard a newer tap',async()=>{
 await act(()=>{tree=create(render());});const opened=jest.mocked(watchPush).mock.calls.at(-1)![1];
 await act(()=>opened({url:'otb://untrusted'}));expect(current.pendingId).toBeNull();
 const first='00000000-0000-0000-0000-000000000001',second='00000000-0000-0000-0000-000000000002';
 await act(()=>opened({notificationId:first}));await act(()=>opened({notificationId:second}));await act(()=>current.clearPending(first));expect(current.pendingId).toBe(second);
});

test('an older badge response cannot overwrite a newer inbox count',async()=>{
 let resolve!:(value:unknown)=>void;jest.mocked(listNotifications).mockReturnValue(new Promise(r=>{resolve=value=>r(value as never);}));
 await act(()=>{tree=create(render());});await act(()=>current.counts(2,'2030-01-02T00:00:00Z'));
 await act(async()=>resolve({notifications:[],unread_count:7,action_count:1,as_of:'2030-01-01T00:00:00Z'}));
 expect(current.unread).toBe(2);
});
