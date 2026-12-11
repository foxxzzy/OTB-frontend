import {apiRequest} from '@/lib/api/client';
import {behaviourRules,BEHAVIOUR_RULES_SHA256} from './behaviourRules';
import type {ReportRecord} from './reporting';
export interface SafetyStatus {rulesVersion:string;rulesSha256:string;rulesAccepted:boolean;suspended:boolean;moderator:boolean}
export function getSafetyStatus(signal?:AbortSignal){return apiRequest<SafetyStatus>('/me/safety',{signal});}
export function acceptBehaviourRules(expectedUserId:string){return apiRequest<void>('/me/behaviour-rules',{method:'POST',expectedUserId,body:{version:behaviourRules.version,sha256:BEHAVIOUR_RULES_SHA256}});}
export type OperatorReport=Omit<ReportRecord,'type'> & {type:ReportRecord['type']|'account';reportedField:string|null;reportedValue:string|null;decisionNote:string|null};
export function operatorReports(page:number,signal?:AbortSignal){return apiRequest<OperatorReport[]>(`/operator/reports?page=${page}`,{signal});}
export function reportContext(id:string,signal?:AbortSignal){return apiRequest<{title:string;text:string}>(`/operator/reports/${id}/context`,{signal});}
export type SafetyAction='remove'|'suspend'|'reinstate'|'allow_correction'|'dismiss'|'resolve';
export function operatorAction(id:string,action:SafetyAction,note:string){return apiRequest<void>(`/operator/reports/${id}/actions`,{method:'POST',body:{action,note}});}
export type BlockTarget={username:string}|{accountId:string;clubId?:string}|{shareId:string;clubId?:string};
export function setBlock(target:BlockTarget,blocked:boolean){return apiRequest<void>('/me/blocks',{method:'PUT',body:{...target,blocked}});}
export function listBlocks(signal?:AbortSignal){return apiRequest<{username:string;displayName:string|null}[]>('/me/blocks',{signal});}
