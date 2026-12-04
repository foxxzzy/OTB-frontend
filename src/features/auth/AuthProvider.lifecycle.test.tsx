import {useContext} from 'react';
import {AuthContext,AuthProvider} from './AuthProvider';
import {supabase} from '@/lib/supabase/client';
import type {AuthContextValue} from './authTypes';
jest.mock('@/lib/supabase/client',()=>({supabase:{auth:{getSession:jest.fn(),onAuthStateChange:jest.fn()}}}));
jest.mock('expo-linking',()=>({getInitialURL:async()=>null,addEventListener:()=>({remove:jest.fn()})}));
jest.mock('./authLinks',()=>({parseAuthCallback:()=>null,authRedirectUrl:()=> 'otb://',RESET_PASSWORD_PATH:'reset-password'}));
const {create,act}=jest.requireActual('react-test-renderer');
let current:AuthContextValue;let tree:ReturnType<typeof create>;
function Capture(){current=useContext(AuthContext)!;return null;}
beforeEach(()=>{jest.clearAllMocks();jest.useFakeTimers();jest.spyOn(console,'error').mockImplementation(()=>{});jest.mocked(supabase.auth.onAuthStateChange).mockReturnValue({data:{subscription:{unsubscribe:jest.fn()}}} as never);});
afterEach(async()=>{await act(()=>tree?.unmount());await jest.advanceTimersByTimeAsync(0);expect(jest.getTimerCount()).toBe(0);jest.restoreAllMocks();jest.useRealTimers();});
test('session restoration cannot leave the app on an infinite skeleton, and Retry recovers',async()=>{
 await act(()=>{tree=create(<AuthProvider><Capture/></AuthProvider>);});
 await act(()=>jest.advanceTimersByTimeAsync(20_000));
 expect(current.state).toMatchObject({status:'initialising',error:{kind:'timeout'}});
 jest.mocked(supabase.auth.getSession).mockResolvedValue({data:{session:null},error:null});
 await act(async()=>{await current.retryInitialise!();});expect(current.state.status).toBe('signedOut');
});
test('a pending restoration can be abandoned safely, and repeated Retry taps share it',async()=>{
 let resolve!:(value:unknown)=>void;jest.mocked(supabase.auth.getSession).mockReturnValue(new Promise(r=>{resolve=r;}) as never);
 await act(()=>{tree=create(<AuthProvider><Capture/></AuthProvider>);});
 let first!:Promise<void>,second!:Promise<void>;
 await act(()=>{first=current.retryInitialise!();second=current.retryInitialise!();});
 expect(first).toBe(second);expect(supabase.auth.getSession).toHaveBeenCalledTimes(1);
 await act(()=>tree.unmount());await first;
 await act(async()=>resolve({data:{session:{user:{id:'obsolete'}}},error:null}));
 expect(current.state.status).toBe('initialising');
});
