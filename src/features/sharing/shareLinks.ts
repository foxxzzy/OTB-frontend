import * as Linking from 'expo-linking';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let pending:string|null=null;
const listeners=new Set<(id:string|null)=>void>();
export function parseShareLink(url:string):string|null{
 for(const prefix of ['otb://',Linking.createURL('/')]){
  if(!prefix||!url.startsWith(prefix))continue;
  const path=url.slice(prefix.length),match=/^shares\/([^/?#]+)\/?$/.exec(path);
  if(match&&uuid.test(match[1]))return match[1];
 }
 return null;
}
export function receiveShareLink(url:string){const id=parseShareLink(url);if(!id)return false;pending=id;for(const listener of listeners)listener(id);return true;}
export function pendingShareLink(){return pending;}
export function clearShareLink(id:string){if(pending!==id)return;pending=null;for(const listener of listeners)listener(null);}
export function subscribeShareLinks(listener:(id:string|null)=>void){listeners.add(listener);listener(pending);return()=>{listeners.delete(listener);};}
