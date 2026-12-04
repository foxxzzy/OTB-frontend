import {withQuerySignal} from '@/lib/network/requests';
import {supabase} from '@/lib/supabase/client';
import {DataAccessError,toDataAccessError} from '@/lib/supabase/dataErrors';
import type {ActivityKind,SchedulingContext} from './schedulingTypes';
export type {ActivityKind,SchedulingContext,SchedulingCommitment} from './schedulingTypes';
export async function getSchedulingContext(kind:ActivityKind,id:string,signal?:AbortSignal):Promise<SchedulingContext> {
 const {data,error}=await withQuerySignal(supabase.rpc('my_scheduling_context',{p_kind:kind,p_target:id}),signal);
 if(error)throw toDataAccessError(error,error.code==='PGRST202'?'Scheduling needs docs/sql/smart-scheduling.sql.':error.message);
 return data as unknown as SchedulingContext;
}
export async function switchCommitment(kind:ActivityKind,id:string,context:SchedulingContext,personalPlaceArranged=false) {
 if(context.conflicts.length!==1 || !context.canSwitch || !context.targetVersion)throw new DataAccessError(context.reason ?? 'Review your plans before switching.');
 const original=context.conflicts[0]!;
 const {error}=await supabase.rpc('switch_my_commitment',{p_target_kind:kind,p_target:id,p_target_version:context.targetVersion,p_origin_kind:original.kind,p_origin:original.id,p_origin_version:original.version,p_request:context.requestId,...(personalPlaceArranged?{p_personal_accepted:true}:{})});
 if(error)throw toDataAccessError(error,error.message);
}
