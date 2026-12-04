import {apiRequest} from '@/lib/api/client';
import {AppError,normaliseError} from '@/lib/network/errors';
export const ACCOUNT_EXPORT_DEADLINE_MS=120_000;
export type AccountDataExport={schema_version:1;account_id:string;snapshot_at:string;records:Record<string,unknown>;attachments:unknown[];coverage:unknown;authentication:unknown};
/** Explicit, reauthenticated read operation. POST is never automatically replayed. */
export async function downloadAccountData(userId:string,password:string,signal?:AbortSignal):Promise<AccountDataExport>{
 try{
  const data=await apiRequest<AccountDataExport>('/me/account/export',{method:'POST',body:{password},expectedUserId:userId,signal,timeoutMs:ACCOUNT_EXPORT_DEADLINE_MS,overallTimeoutMs:ACCOUNT_EXPORT_DEADLINE_MS});
  if(data?.schema_version!==1||data.account_id!==userId||!data.records||!Array.isArray(data.attachments))throw new AppError('server','The account download was incomplete. Please try again or contact support.');
  return data;
 }catch(failure){
  const error=normaliseError(failure);
  if(['timeout','server','connection','offline'].includes(error.kind))error.message='Couldn’t prepare your complete account download. Please try again or contact support.';
  throw error;
 }
}
