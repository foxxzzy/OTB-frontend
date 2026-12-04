import {normaliseError} from '@/lib/network/errors';
import {isSharedGame} from './validation';
import {apiRequest} from '@/lib/api/client';
import type {ShareEditorContext,ShareInput,SharedGameDTO,SharePreview,ClubGameRecord} from './types';
export const getShareEditor=(gameId:string,signal?:AbortSignal)=>apiRequest<ShareEditorContext>(`/games/${encodeURIComponent(gameId)}/share`,{signal});
export async function previewShare(gameId:string,input:ShareInput,signal?:AbortSignal){try{return await apiRequest<SharePreview>(`/games/${encodeURIComponent(gameId)}/share/preview`,{method:'POST',body:input,signal});}catch(failure){const error=normaliseError(failure);if(error.uncertainWrite)error.message='Couldn’t load the sharing preview. Please try again.';throw error;}}
export const saveShare=(gameId:string,input:ShareInput)=>apiRequest<{shareId:string}>(`/games/${encodeURIComponent(gameId)}/share`,{method:input.expectedVersion===null?'POST':'PATCH',body:input});
export const revokeShare=(gameId:string,version:number)=>apiRequest<void>(`/games/${encodeURIComponent(gameId)}/share`,{method:'DELETE',body:{version}});
export const getShare=async(shareId:string,clubId?:string,signal?:AbortSignal)=>{const dto=await apiRequest<SharedGameDTO>(`/shares/${encodeURIComponent(shareId)}${clubId?`?clubId=${encodeURIComponent(clubId)}`:''}`,{signal});if(!isSharedGame(dto))throw Error('This share needs the current sharing update.');return dto;};
export const getSharePgn=(shareId:string)=>apiRequest<string>(`/shares/${encodeURIComponent(shareId)}/export`);
export const moderateShare=(clubId:string,shareId:string,action:'report'|'hide'|'restore',reason='')=>apiRequest<void>(`/clubs/${encodeURIComponent(clubId)}/shares/${encodeURIComponent(shareId)}/moderation`,{method:'POST',body:{action,reason}});
export const getReportingAccess=(gameId:string,signal?:AbortSignal)=>apiRequest<string[]>(`/games/${encodeURIComponent(gameId)}/reporting-access`,{signal});
export const saveReportingAccess=(gameId:string,clubIds:string[])=>apiRequest<string[]>(`/games/${encodeURIComponent(gameId)}/reporting-access`,{method:'PUT',body:{clubIds}});
export const listClubRecords=(clubId:string,signal?:AbortSignal)=>apiRequest<Omit<ClubGameRecord,'moves'>[]>(`/clubs/${encodeURIComponent(clubId)}/records`,{signal});
export const getClubRecord=(clubId:string,recordId:string,signal?:AbortSignal)=>apiRequest<ClubGameRecord>(`/clubs/${encodeURIComponent(clubId)}/records/${encodeURIComponent(recordId)}`,{signal});
export const getShareRecord=(clubId:string,shareId:string,signal?:AbortSignal)=>apiRequest<ClubGameRecord>(`/clubs/${encodeURIComponent(clubId)}/share-records/${encodeURIComponent(shareId)}`,{signal});
