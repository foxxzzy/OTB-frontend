import {apiRequest} from '@/lib/api/client';
import {supabase} from '@/lib/supabase/client';
import {DataAccessError,toDataAccessError} from '@/lib/supabase/dataErrors';
import type {EcfArchive} from './archiveTypes';
export const getEcfResults=(signal?:AbortSignal)=>apiRequest<EcfArchive>('/me/ecf/results',{signal});
export const refreshEcfResults=()=>apiRequest<EcfArchive>('/me/ecf/results/refresh',{method:'POST'});
export async function getEcfResult(id:string,signal?:AbortSignal){
  const archive=await getEcfResults(signal);const result=archive.results.find(r=>r.id===id);
  if(!result)throw new DataAccessError('This ECF result is unavailable for your linked identity.');return result;
}
export async function linkEcfResult(gameId:string,resultId:string|null,confirmConflict=false){
  const {error}=await supabase.rpc('link_ecf_result',{p_game:gameId,p_result:resultId,p_confirm_conflict:confirmConflict});
  if(error)throw toDataAccessError(error,error.code==='23505'?'This result is already attached to another recorded game.':error.message || 'Couldn’t update this link.');
}
