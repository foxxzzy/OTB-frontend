import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import {getCurrentUserId} from '@/lib/supabase/currentUserId';
import {registerPushDevice,deactivatePushDevice} from './notificationRepository';
import {registerThisDevice,deactivateThisDevice,watchPush} from './pushRegistration';
jest.mock('expo-notifications',()=>({AndroidImportance:{DEFAULT:3},setNotificationChannelAsync:jest.fn(),getPermissionsAsync:jest.fn(),requestPermissionsAsync:jest.fn(),getExpoPushTokenAsync:jest.fn(),setNotificationHandler:jest.fn(),addNotificationReceivedListener:jest.fn(),addNotificationResponseReceivedListener:jest.fn(),addPushTokenListener:jest.fn(),getLastNotificationResponseAsync:jest.fn(),clearLastNotificationResponseAsync:jest.fn()}));
jest.mock('expo-constants',()=>({__esModule:true,default:{executionEnvironment:'standalone',easConfig:{projectId:'project'}}}));
jest.mock('expo-crypto',()=>({randomUUID:()=> 'installation-id'}));
jest.mock('expo-secure-store',()=>({getItemAsync:jest.fn(),setItemAsync:jest.fn(),WHEN_UNLOCKED_THIS_DEVICE_ONLY:'device-only'}));
jest.mock('@/lib/supabase/currentUserId',()=>({getCurrentUserId:jest.fn()}));
jest.mock('./notificationRepository',()=>({registerPushDevice:jest.fn(),deactivatePushDevice:jest.fn()}));
jest.mock('react-native',()=>({Platform:{OS:'android'}}));
beforeEach(()=>{
 jest.clearAllMocks();jest.mocked(getCurrentUserId).mockResolvedValue('user');jest.mocked(SecureStore.getItemAsync).mockResolvedValue('installation-id');
 jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({granted:true,canAskAgain:true} as never);
 jest.mocked(Notifications.getExpoPushTokenAsync).mockResolvedValue({data:'ExpoPushToken[deviceToken]'} as never);
 jest.mocked(Notifications.getLastNotificationResponseAsync).mockResolvedValue(null);
});
test('refusing permission never registers a token and keeps the inbox independent',async()=>{
 jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({granted:false,canAskAgain:false} as never);
 expect(await registerThisDevice(true)).toBe('denied');expect(registerPushDevice).not.toHaveBeenCalled();expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();expect(deactivatePushDevice).toHaveBeenCalledWith('installation-id');
});
test('automatic registration never prompts; contextual setup asks only when allowed',async()=>{
 jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({granted:false,canAskAgain:true} as never);
 expect(await registerThisDevice(false)).toBe('undetermined');expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
 jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue({granted:true,canAskAgain:true} as never);
 expect(await registerThisDevice(true)).toBe('granted');expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);expect(registerPushDevice).toHaveBeenCalledWith('installation-id','ExpoPushToken[deviceToken]','project','android','user',expect.any(Number));
});
test('simultaneous registration attempts coalesce and create the Android channel before the token',async()=>{
 await Promise.all([registerThisDevice(),registerThisDevice()]);expect(registerPushDevice).toHaveBeenCalledTimes(1);expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledTimes(1);
 expect(jest.mocked(Notifications.setNotificationChannelAsync).mock.invocationCallOrder[0]).toBeLessThan(jest.mocked(Notifications.getExpoPushTokenAsync).mock.invocationCallOrder[0]);
});
test('logout invalidates registration still waiting for the Expo token',async()=>{
 let resolve!:(value:unknown)=>void;jest.mocked(Notifications.getExpoPushTokenAsync).mockReturnValue(new Promise(r=>{resolve=r;}) as never);
 const registration=registerThisDevice().catch(error=>error);for(let i=0;i<15;i++)await Promise.resolve();
 await deactivateThisDevice();resolve({data:'ExpoPushToken[oldToken]'});
 expect(await registration).toMatchObject({kind:'cancelled'});expect(registerPushDevice).not.toHaveBeenCalled();
});
test('account changes cannot attach a delayed old registration to another user',async()=>{
 jest.mocked(getCurrentUserId).mockResolvedValueOnce('old-user').mockResolvedValue('new-user');
 await expect(registerThisDevice()).rejects.toMatchObject({kind:'cancelled'});expect(registerPushDevice).not.toHaveBeenCalled();
});
test('cold-start taps, live responses and token changes are observed, then listeners are cleaned up',async()=>{
 const remove=jest.fn();jest.mocked(Notifications.addNotificationReceivedListener).mockReturnValue({remove});jest.mocked(Notifications.addNotificationResponseReceivedListener).mockReturnValue({remove});jest.mocked(Notifications.addPushTokenListener).mockReturnValue({remove});
 jest.mocked(Notifications.getLastNotificationResponseAsync).mockResolvedValue({notification:{request:{content:{data:{notificationId:'cold'}}}}} as never);
 const opened=jest.fn(),received=jest.fn(),token=jest.fn();const stop=watchPush(received,opened,token);await Promise.resolve();expect(opened).toHaveBeenCalledWith({notificationId:'cold'});
 jest.mocked(Notifications.addNotificationReceivedListener).mock.calls[0][0]({} as never);expect(received).toHaveBeenCalledTimes(1);
 jest.mocked(Notifications.addNotificationResponseReceivedListener).mock.calls[0][0]({notification:{request:{content:{data:{notificationId:'live'}}}}} as never);expect(opened).toHaveBeenCalledWith({notificationId:'live'});
 jest.mocked(Notifications.addPushTokenListener).mock.calls[0][0]({} as never);expect(token).toHaveBeenCalledTimes(1);
 stop();expect(remove).toHaveBeenCalledTimes(3);jest.mocked(Notifications.addNotificationReceivedListener).mock.calls[0][0]({} as never);expect(received).toHaveBeenCalledTimes(1);
});

test('a contextual permission request is not lost behind an automatic permission check',async()=>{
 let resolve!:(value:unknown)=>void;jest.mocked(Notifications.getPermissionsAsync).mockReturnValueOnce(new Promise(r=>{resolve=r;}) as never).mockResolvedValue({granted:false,canAskAgain:true} as never);
 jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue({granted:true,canAskAgain:true} as never);
 const automatic=registerThisDevice(false);for(let i=0;i<25;i++)await Promise.resolve();const contextual=registerThisDevice(true);
 resolve({granted:false,canAskAgain:true});await automatic;expect(await contextual).toBe('granted');expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
});

test('a delayed cold-start response cannot replace a newer live notification tap',async()=>{
 const remove=jest.fn();jest.mocked(Notifications.addNotificationReceivedListener).mockReturnValue({remove});jest.mocked(Notifications.addNotificationResponseReceivedListener).mockReturnValue({remove});jest.mocked(Notifications.addPushTokenListener).mockReturnValue({remove});
 let resolve!:(value:unknown)=>void;jest.mocked(Notifications.getLastNotificationResponseAsync).mockReturnValue(new Promise(r=>{resolve=r;}) as never);
 const opened=jest.fn();const stop=watchPush(jest.fn(),opened,jest.fn());
 jest.mocked(Notifications.addNotificationResponseReceivedListener).mock.calls[0][0]({notification:{request:{content:{data:{notificationId:'new'}}}}} as never);
 resolve({notification:{request:{content:{data:{notificationId:'old'}}}}});await Promise.resolve();
 expect(opened.mock.calls).toEqual([[{notificationId:'new'}]]);stop();
});
