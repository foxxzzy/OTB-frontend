import {withDeadline} from '@/lib/network/requests';
/** Feature cleanup runs before credentials are removed; a failed cleanup cannot block logout. */
const hooks=new Set<()=>Promise<unknown>>();
export function beforeSignOut(hook:()=>Promise<unknown>){hooks.add(hook);return()=>{hooks.delete(hook);};}
export async function runBeforeSignOut(){await withDeadline(()=>Promise.allSettled([...hooks].map(hook=>Promise.resolve().then(hook))),3000).catch(()=>{});}
