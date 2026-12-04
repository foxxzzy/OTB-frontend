export type {
  EcfIdentity, EcfPreview, EcfRatingSummary, EcfSummary, EcfHistoryUpdate, RatingHistoryPoint,
  EcfTimeControl,
} from './ecfApiTypes';

import type { EcfSummary } from './ecfApiTypes';
import type {AppError} from '@/lib/network/errors';

export type EcfState =
  | { status: 'unlinked' }
  | { status: 'loading' }
  | { status: 'ready'; summary: EcfSummary;refreshError?:AppError }
  | { status: 'error'; message: string;error?:AppError };
