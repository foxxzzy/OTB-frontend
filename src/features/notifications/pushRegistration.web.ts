export type PermissionState='granted'|'denied'|'undetermined'|'unsupported';
export function pushSupported(){return false;}
export async function pushPermission():Promise<PermissionState>{return 'unsupported';}
export async function registerThisDevice(_ask=false):Promise<PermissionState>{return 'unsupported';}
export async function deactivateThisDevice(){}
export function watchPush(_received:()=>void,_opened:(data:unknown)=>void,_token:()=>void){return()=>{};}
export async function clearOpenedPush(){}
export async function setPushBadge(_count:number){}
