import {useAuth} from '@/features/auth/useAuth';
import {useNotifications} from './NotificationsProvider';
import {getNotification,markNotificationRead} from './notificationRepository';
import {NotificationNavigationBridge} from './NotificationNavigationBridge';
import {AppError} from '@/lib/network/errors';
jest.mock('@/features/auth/useAuth',()=>({useAuth:jest.fn()}));
jest.mock('./NotificationsProvider',()=>({useNotifications:jest.fn()}));
jest.mock('./notificationRepository',()=>({getNotification:jest.fn(),markNotificationRead:jest.fn()}));
jest.mock('./pushRegistration',()=>({clearOpenedPush:async()=>{}}));
const mockToast=jest.fn();jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>mockToast}));
const {create,act}=jest.requireActual('react-test-renderer');
let tree:ReturnType<typeof create>;const clear=jest.fn(),changed=jest.fn();
const navigation={isReady:()=>true,getRootState:jest.fn(),getCurrentRoute:()=>({name:'Welcome'}),navigate:jest.fn()};
beforeEach(()=>{jest.clearAllMocks();jest.spyOn(console,'error').mockImplementation(()=>{});jest.mocked(useNotifications).mockReturnValue({pendingId:'notice',clearPending:clear,changed} as never);});
afterEach(async()=>{await act(()=>tree?.unmount());jest.restoreAllMocks();});
const render=()=> <NotificationNavigationBridge navigation={navigation as never} ready epoch={0}/>;
test('a cold-start tap waits for normal sign-in and profile setup before resolving an owned notification',async()=>{
 navigation.getRootState.mockReturnValue({routeNames:['Welcome','SignIn']});jest.mocked(useAuth).mockReturnValue({state:{status:'signedOut'}} as never);
 await act(()=>{tree=create(render());});expect(navigation.navigate).toHaveBeenCalledWith('SignIn');expect(getNotification).not.toHaveBeenCalled();
 navigation.getRootState.mockReturnValue({routeNames:['ProfileSetup']});jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:'user'}}} as never);
 await act(()=>tree.update(render()));expect(getNotification).not.toHaveBeenCalled();
 navigation.getRootState.mockReturnValue({routeNames:['Fixture','Notifications']});jest.mocked(getNotification).mockResolvedValue({id:'notice',fixture_id:'fixture',action:'selection',needs_action:false,can_open:true} as never);
 await act(()=>tree.update(<NotificationNavigationBridge navigation={navigation as never} ready epoch={1}/>));
 expect(markNotificationRead).toHaveBeenCalledWith('notice');expect(navigation.navigate).toHaveBeenLastCalledWith('Fixture',{fixtureId:'fixture',manage:false,respond:true});expect(clear).toHaveBeenCalledWith('notice');
});
test('a deleted or inaccessible fixture leaves a usable inbox instead of executing a stale action',async()=>{
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:'user'}}} as never);navigation.getRootState.mockReturnValue({routeNames:['Fixture','Notifications']});
 jest.mocked(getNotification).mockRejectedValue(new AppError('not_found'));
 await act(()=>{tree=create(render());});expect(navigation.navigate).toHaveBeenLastCalledWith('Notifications');expect(markNotificationRead).not.toHaveBeenCalled();expect(mockToast).toHaveBeenCalledWith('This notification is no longer available.');
});
test('navigating away or changing accounts cancels an obsolete notification lookup',async()=>{
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:'user'}}} as never);navigation.getRootState.mockReturnValue({routeNames:['Fixture','Notifications']});
 let resolve!:(value:unknown)=>void;jest.mocked(getNotification).mockImplementation((_id,signal)=>new Promise((r,no)=>{resolve=value=>r(value as never);signal?.addEventListener('abort',()=>no(new AppError('cancelled')));}));
 await act(()=>{tree=create(render());});await act(()=>tree.unmount());await act(async()=>resolve({id:'obsolete'}));expect(navigation.navigate).not.toHaveBeenCalled();expect(clear).not.toHaveBeenCalled();
});

test('backing out of sign-in does not trap the user in a redirect loop',async()=>{
 navigation.getRootState.mockReturnValue({routeNames:['Welcome','SignIn']});jest.mocked(useAuth).mockReturnValue({state:{status:'signedOut'}} as never);
 await act(()=>{tree=create(render());});expect(navigation.navigate).toHaveBeenCalledTimes(1);
 await act(()=>tree.update(<NotificationNavigationBridge navigation={navigation as never} ready epoch={1}/>));expect(navigation.navigate).toHaveBeenCalledTimes(1);
});
