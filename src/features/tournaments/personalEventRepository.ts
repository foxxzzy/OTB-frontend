import {withQuerySignal} from '@/lib/network/requests';
import {supabase} from '@/lib/supabase/client';
import {getCurrentUserId} from '@/lib/supabase/currentUserId';
import {toDataAccessError} from '@/lib/supabase/dataErrors';
import type {ClubEventInput} from '@/features/club/clubApiTypes';
import {normalizeChessResultsUrl} from './chessResults';
import type {Tournament} from './tournamentTypes';
import {toTournament} from './tournamentRepository';
export async function listPersonalEvents(signal?:AbortSignal){
 const userId=await getCurrentUserId(signal);const rows:Tournament[]=[];
 for(let offset=0;;offset+=500){
  const {data,error}=await withQuerySignal(supabase.from('events').select('*').eq('owner_id',userId).order('starts_at').order('id').range(offset,offset+499),signal);
  if(error)throw toDataAccessError(error,'Couldn’t load your events. Please try again.');
  rows.push(...data.map(row=>toTournament({...row,personal_can_manage:true})));if(data.length<500)return rows;
 }
}
export async function savePersonalEvent(input:ClubEventInput,going:boolean,eventId?:string){
 const {data,error}=await supabase.rpc('save_personal_event',{p_details:{...input,chess_results_url:normalizeChessResultsUrl(input.chess_results_url ?? '')},p_event:eventId ?? null,p_going:going});
 if(error)throw toDataAccessError(error,error.code==='PGRST202'?'Personal events aren’t available yet. Please try again later.':error.message);
 return data;
}
export async function deletePersonalEvent(eventId:string){
 const {error}=await supabase.rpc('delete_personal_event',{p_event:eventId});if(error)throw toDataAccessError(error,error.message);
}
