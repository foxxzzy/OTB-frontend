import {AuthRetryableFetchError} from '@supabase/supabase-js';
import {AuthProvider} from './AuthProvider';
import {supabase} from '@/lib/supabase/client';
import type {AuthContextValue} from './authTypes';
import {useEffect} from 'react';
import * as Linking from 'expo-linking';
import {parseAuthCallback} from './authLinks';
jest.mock('react',()=>({...jest.requireActual('react'),useCallback:(fn:unknown)=>fn,useRef:(value:unknown)=>({current:value}),useEffect:jest.fn(),useMemo:(fn:()=>unknown)=>fn(),useState:(value:unknown)=>[value,jest.fn()]}));
jest.mock('@/lib/supabase/client',()=>({supabase:{auth:{signUp:jest.fn(),exchangeCodeForSession:jest.fn(),setSession:jest.fn()}}}));
jest.mock('expo-linking',()=>({getInitialURL:jest.fn(()=>Promise.resolve(null)),addEventListener:jest.fn(()=>({remove:jest.fn()}))}));
jest.mock('./authLinks',()=>({authRedirectUrl:()=> 'otb://',parseAuthCallback:jest.fn(),RESET_PASSWORD_PATH:'reset-password'}));
function actions(){return AuthProvider({children:null}).props.value as AuthContextValue;}
beforeEach(()=>jest.clearAllMocks());
test('signup preserves the existing Supabase flow and email confirmation result',async()=>{
 jest.mocked(supabase.auth.signUp).mockResolvedValue({data:{session:null},error:null} as never);
 const credentials={email:'someone@example.test',password:'test-password'};
 expect(await actions().signUp(credentials)).toEqual({ok:true,needsEmailConfirmation:true});
 expect(supabase.auth.signUp).toHaveBeenCalledWith({...credentials,options:{emailRedirectTo:'otb://'}});
});
test('HTTP 500 during account creation is not reported as a lost connection',async()=>{
 const warning=jest.spyOn(console,'warn').mockImplementation(()=>{});
 try {
  jest.mocked(supabase.auth.signUp).mockResolvedValue({data:{session:null},error:new AuthRetryableFetchError('Database error saving new user',500)} as never);
  expect(await actions().signUp({email:'private@example.test',password:'private-password'})).toEqual({ok:false,message:'The account service is having trouble. Please try again shortly.'});
  expect(JSON.stringify(warning.mock.calls)).not.toMatch(/private@example|private-password/);
 }finally{warning.mockRestore();}
});
test('only validated PKCE callbacks are exchanged, and duplicate link events are ignored',async()=>{
 jest.mocked(supabase.auth.exchangeCodeForSession).mockResolvedValue({error:null} as never);
 jest.mocked(parseAuthCallback).mockImplementation(url=>url==='otb://?code=valid'?{kind:'code',code:'valid'}:null);
 actions();const cleanup=jest.mocked(useEffect).mock.calls[1][0]() as ()=>void;
 const listener=jest.mocked(Linking.addEventListener).mock.calls[0][1];
 listener({url:'https://evil.example/?code=foreign'});
 listener({url:'otb://?code=valid'});listener({url:'otb://?code=valid'});
 await Promise.resolve();await Promise.resolve();
 expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledTimes(1);
 expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith('valid');
 expect(supabase.auth.setSession).not.toHaveBeenCalled();cleanup();
});
test('rejected implicit-token links cannot replace the current session',async()=>{
 jest.mocked(parseAuthCallback).mockReturnValue({kind:'error',message:'Use a new link'});
 actions();jest.mocked(useEffect).mock.calls[1][0]();
 jest.mocked(Linking.addEventListener).mock.calls[0][1]({url:'otb://#access_token=attacker&refresh_token=attacker'});
 await Promise.resolve();expect(supabase.auth.exchangeCodeForSession).not.toHaveBeenCalled();expect(supabase.auth.setSession).not.toHaveBeenCalled();
});
