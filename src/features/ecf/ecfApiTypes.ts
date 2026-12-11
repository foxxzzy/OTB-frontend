/** Public ECF API contracts; keep aligned with OTB-Backend-repo's response types. */
export type EcfClub = { code: string; name: string };

export interface EcfIdentity {
  ecfCode: string;
  name: string;
  memberNumber: number | null;
  membershipCategory: string | null;
  membershipDueDate: string | null;
  fideId: string | null;
  title: string | null;
  federation: string | null;
  lastGameDate: string | null;
  primaryClub: EcfClub | null;
  clubs: EcfClub[];
}

export interface RatingHistoryPoint {
  effectiveDate: string;
  rating: number;
  originalRating: number | null;
  category: string | null;
}

export type EcfTimeControl = 'standard' | 'rapid' | 'blitz';

export interface EcfRatingSummary {
  domain: EcfTimeControl;
  currentRating: number | null;
  previousRating: number | null;
  change: number | null;
  effectiveDate: string | null;
  history: RatingHistoryPoint[];
}

export interface EcfSummary {
  refreshMessage?: string | undefined;
  identity: EcfIdentity;
  rating: EcfRatingSummary;
  historyComplete: boolean;
  historySync?: 'queued' | 'running' | 'complete' | 'failed';
  resultsSync?: 'queued' | 'running' | 'complete' | 'failed';
  syncStatus?: 'queued' | 'running' | 'complete' | 'failed';
  lastSyncedAt?: string | null;
  syncError?: string | null;
  activity?: EcfActivity | null;
  timeControls?: Record<EcfTimeControl, { rating: EcfRatingSummary; activity: EcfActivity | null }>;
}

export interface EcfRecord { games: number; wins: number; draws: number; losses: number }
export interface EcfActivity extends EcfRecord {
  source: 'ECF';
  recentForm: Array<'win' | 'draw' | 'loss'>;
  month: EcfRecord;
  white: EcfRecord;
  black: EcfRecord;
  latestGameDate: string | null;
}

export type EcfHistoryUpdate = Omit<EcfSummary, 'identity'> & { identity?: EcfIdentity };
export type EcfPreview = {
  identity: Pick<EcfIdentity, 'ecfCode' | 'name'>;
  rating: Pick<EcfRatingSummary, 'domain' | 'currentRating' | 'effectiveDate'>;
};
