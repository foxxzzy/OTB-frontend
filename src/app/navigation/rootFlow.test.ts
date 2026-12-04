import {rootFlow} from './rootFlow';
test('private app routes remain unavailable while session/profile checks are pending or failed',()=>{
 for(const authStatus of ['initialising','signedOut','signedIn'] as const)for(const profileStatus of ['signedOut','loading','error','ready'] as const)for(const profileComplete of [false,true]){
  const result=rootFlow({authStatus,profileStatus,profileComplete,recoveringPassword:false});
  expect(result==='app').toBe(authStatus==='signedIn'&&profileStatus==='ready'&&profileComplete);
 }
});
test('existing password recovery and required completion flows retain priority',()=>{
 expect(rootFlow({authStatus:'signedIn',profileStatus:'error',profileComplete:false,recoveringPassword:true})).toBe('passwordRecovery');
 expect(rootFlow({authStatus:'signedIn',profileStatus:'ready',profileComplete:false,recoveringPassword:false})).toBe('profileSetup');
 expect(rootFlow({authStatus:'signedOut',profileStatus:'ready',profileComplete:true,recoveringPassword:true})).toBe('signedOut');
});
