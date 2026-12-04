import {apiRequest} from '@/lib/api/client';
import {normaliseError} from '@/lib/network/errors';

/** Never automatically replay deletion after an ambiguous network failure. */
export async function deleteOwnAccount(userId:string,password:string,confirmation:string){
 try{
  await apiRequest<void>('/me/account',{method:'DELETE',body:{password,confirmation},expectedUserId:userId,timeoutMs:30_000,overallTimeoutMs:30_000});
 }catch(failure){
  const error=normaliseError(failure);
  if(['timeout','connection','server'].includes(error.kind))error.message='We couldn’t confirm account deletion. Some files may already have been removed. Check whether you can still sign in before trying again.';
  throw error;
 }
}
