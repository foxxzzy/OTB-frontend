export type RootFlow = 'startup' | 'signedOut' | 'passwordRecovery' | 'profileSetup' | 'app';
/** Public legal routes sit outside this flow; private app screens require completed checks. */
export function rootFlow(input: {
  authStatus: 'initialising' | 'signedOut' | 'signedIn';
  recoveringPassword: boolean;
  profileStatus: 'signedOut' | 'loading' | 'error' | 'ready';
  profileComplete: boolean;
}): RootFlow {
  if (input.authStatus === 'initialising') return 'startup';
  if (input.authStatus === 'signedOut') return 'signedOut';
  if (input.recoveringPassword) return 'passwordRecovery';
  if (input.profileStatus !== 'ready') return 'startup';
  return input.profileComplete ? 'app' : 'profileSetup';
}
