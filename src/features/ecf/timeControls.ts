import type { EcfSummary, EcfTimeControl } from './ecfTypes';

export const ECF_TIME_CONTROLS = [
  { value: 'standard', label: 'Standard' },
  { value: 'rapid', label: 'Rapid' },
  { value: 'blitz', label: 'Blitz' },
] satisfies Array<{ value: EcfTimeControl; label: string }>;

export function getEcfActivity(summary: EcfSummary, domain?: EcfTimeControl) {
  return domain ? summary.timeControls?.[domain]?.activity ?? null : summary.activity ?? null;
}

export function getEcfRating(summary: EcfSummary, domain: EcfTimeControl) {
  return summary.timeControls?.[domain]?.rating ?? (domain === 'standard' ? summary.rating : null);
}
