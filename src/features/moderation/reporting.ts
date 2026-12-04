import {apiRequest} from '@/lib/api/client';
export const CONTENT_REASONS=[
 {value:'abuse',label:'Inappropriate or abusive content'},
 {value:'privacy',label:'Privacy or personal information concern'},
 {value:'incorrect',label:'Incorrect or misleading information'},
 {value:'other',label:'Other'},
] as const;
export const NAME_REASONS=[
 {value:'offensive_name',label:'Offensive or inappropriate name'},
 {value:'impersonation',label:'Impersonation'},
 {value:'harassment',label:'Harassment or discrimination'},
 {value:'other',label:'Other'},
] as const;
export type ReportTarget={type:'share'|'fixture'|'event';targetId:string;clubId?:string}|{type:'account';targetId?:string;clubId?:string;targetUsername?:string};
export type ReportReason=typeof CONTENT_REASONS[number]['value']|typeof NAME_REASONS[number]['value'];
export type ReportRecord={id:string;type:'share'|'fixture'|'event';targetId:string|null;reason:ReportReason;explanation:string;status:'pending'|'resolved'|'dismissed';createdAt:string;resolvedAt:string|null;resolutionNote:string|null};
export function submitReport(target:ReportTarget,details:{destination:'club'|'otb';reason:ReportReason;explanation:string;field?:'username'|'display_name'}){
 return apiRequest<{id:string}>('/reports',{method:'POST',body:{...target,...details}});
}
export function listReports(clubId:string,page:number,signal?:AbortSignal){return apiRequest<ReportRecord[]>(`/clubs/${clubId}/reports?page=${page}`,{signal});}
export function resolveReport(reportId:string,status:'resolved'|'dismissed',note:string){return apiRequest<void>(`/reports/${reportId}`,{method:'PATCH',body:{status,note}});}
