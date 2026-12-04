import { apiRequest, ApiError } from '@/lib/api/client';

import type { EcfPreview, EcfSummary, EcfHistoryUpdate } from './ecfTypes';

export function previewEcfIdentity(ecfCode: string,signal?:AbortSignal): Promise<EcfPreview> {
  return apiRequest(`/ecf/player/${encodeURIComponent(ecfCode)}`,{signal});
}

export function claimEcfIdentity(ecfCode: string): Promise<EcfSummary> {
  return apiRequest('/me/ecf/claim', { method: 'POST', body: { ecfCode } });
}

export function getMyEcfHistory(signal?:AbortSignal): Promise<EcfHistoryUpdate> {
  return apiRequest('/me/ecf/history', {signal});
}

export function disconnectEcfIdentity(): Promise<void> {
  return apiRequest('/me/ecf', { method: 'DELETE' });
}

export async function getMyEcfSummary(forceRefresh = false,signal?:AbortSignal): Promise<EcfSummary | null> {
  try {
    return await (forceRefresh ? apiRequest<EcfSummary>('/me/ecf/refresh', { method: 'POST',signal }) : apiRequest<EcfSummary>('/me/ecf',{signal}));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
