import {render,act,waitFor} from '@testing-library/react-native';
import type {Session} from '@supabase/supabase-js';
import {AuthProvider} from './AuthProvider';
import {useAuth} from './useAuth';
import {supabase} from '@/lib/supabase/client';
import {deleteOwnAccount} from './accountDeletion';
import {runBeforeSignOut} from './signOutHooks';
jest.mock('./signOutHooks',()=>({runBeforeSignOut:jest.fn(async()=>{})}));
jest.mock('./accountDeletion',()=>({deleteOwnAccount:jest.fn()}));
jest.mock('@/lib/supabase/client',()=>({supabase:{auth:{onAuthStateChange:jest.fn(),getSession:jest.fn(),signOut:jest.fn()}}}));
jest.mock('expo-linking',()=>({getInitialURL:async()=>null,addEventListener:()=>({remove:jest.fn()})}));
jest.mock('./authLinks',()=>({parseAuthCallback:()=>null,authRedirectUrl:()=> 'otb://',RESET_PASSWORD_PATH:'reset-password'}));
let current:ReturnType<typeof useAuth>;let emit:(event:string,session:Session|null)=>void;
function Capture(){current=useAuth();return null;}
const session=(id:string)=>({user:{id},access_token:'synthetic',refresh_token:'synthetic'} as Session);
beforeEach(()=>{jest.clearAllMocks();jest.mocked(supabase.auth.onAuthStateChange).mockImplementation(callback=>{emit=callback as typeof emit;return {data:{subscription:{unsubscribe:jest.fn()}}} as never;});jest.mocked(supabase.auth.signOut).mockImplementation(async()=>{emit('SIGNED_OUT',null);return {error:null};});});
async function show(){const tree=await render(<AuthProvider><Capture/></AuthProvider>);await act(()=>emit('SIGNED_IN',session('original')));return tree;}
test('deletion is bound to the original account, coalesces rapid attempts and signs out only after confirmed success',async()=>{
 let finish!:()=>void;jest.mocked(deleteOwnAccount).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));const tree=await show();let a!:Promise<unknown>,b!:Promise<unknown>;
 await act(()=>{a=current.deleteAccount('password','DELETE');b=current.deleteAccount('password','DELETE');});expect(a).toBe(b);expect(deleteOwnAccount).toHaveBeenCalledTimes(1);expect(supabase.auth.signOut).not.toHaveBeenCalled();
 await act(async()=>{finish();expect(await a).toEqual({ok:true});});await waitFor(()=>expect(current.state.status).toBe('signedOut'));expect(supabase.auth.signOut).toHaveBeenCalledWith({scope:'local'});await tree.unmount();
});
test('failed deletion retains the session; an old success cannot log a replacement account out',async()=>{
 jest.mocked(deleteOwnAccount).mockRejectedValueOnce(Error('Temporary failure'));const tree=await show();await act(async()=>{expect(await current.deleteAccount('password','DELETE')).toMatchObject({ok:false});});expect(current.state.status).toBe('signedIn');expect(supabase.auth.signOut).not.toHaveBeenCalled();
 let finish!:()=>void;jest.mocked(deleteOwnAccount).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));let pending!:Promise<unknown>;await act(()=>{pending=current.deleteAccount('password','DELETE');});await act(()=>emit('SIGNED_IN',session('replacement')));
 await act(async()=>{finish();await pending;});expect(current.state).toMatchObject({status:'signedIn',user:{id:'replacement'}});expect(supabase.auth.signOut).not.toHaveBeenCalled();await tree.unmount();
});
test('account switching during asynchronous device cleanup cannot log the replacement account out',async()=>{
 let finish!:()=>void;jest.mocked(runBeforeSignOut).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
 jest.mocked(deleteOwnAccount).mockResolvedValueOnce();const tree=await show();let pending!:Promise<unknown>;
 await act(()=>{pending=current.deleteAccount('password','DELETE');});
 await act(()=>emit('SIGNED_IN',session('replacement')));
 await act(async()=>{finish();await pending;});
 expect(current.state).toMatchObject({status:'signedIn',user:{id:'replacement'}});expect(supabase.auth.signOut).not.toHaveBeenCalled();await tree.unmount();
});
