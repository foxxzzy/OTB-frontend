// The ECF code and FIDE ID a user enters for themselves (profiles.ecf_code /
// profiles.fide_id): tidying, format checks, then the existence check
// (chessIdVerification.ts) before saving. Onboarding requires ECF; FIDE stays optional.
// This general formatter also supports existing settings and empty optional IDs.

import { verifyEcfCode, verifyFideId, type IdCheckResult } from './chessIdVerification';
import { getErrorMessage } from '@/lib/supabase/dataErrors';

/**
 * ECF rating codes are six digits with an optional check letter A-L.
 * (Not the ECF membership number, which looks like "ME012345".)
 */
const ECF_CODE = /^\d{6}[A-L]?$/;
/** FIDE IDs are plain numbers, currently up to nine digits. */
const FIDE_ID = /^\d{1,10}$/;

export const ECF_CODE_HINT = 'six digits, optionally followed by A–L, e.g. 123456A';
export const RATING_NOTE = 'Connect your ECF code to show your current Standard rating and ECF form. FIDE ratings are not available yet.';

/** Upper-cases and trims surrounding whitespace. Empty → null. */
export function normaliseEcfCode(input: string): string | null {
  const code = input.trim().toUpperCase();
  return code || null;
}

/** Removes spaces: "4 001 234" → "4001234". Empty → null. */
export function normaliseFideId(input: string): string | null {
  const id = input.replace(/\s+/g, '');
  return id || null;
}

export interface ChessIdErrors {
  ecfCode: string | null;
  fideId: string | null;
}

export function checkChessIdFormats(ecfCode: string | null, fideId: string | null): ChessIdErrors {
  return {
    ecfCode: ecfCode && !ECF_CODE.test(ecfCode) ? `ECF codes are ${ECF_CODE_HINT}.` : null,
    fideId: fideId && !FIDE_ID.test(fideId) ? 'FIDE IDs are numbers only.' : null,
  };
}

export type PreparedChessIds =
  | {
      ok: true;
      ecfCode: string | null;
      fideId: string | null;
      /** Per ID: null when not entered or unchanged (not re-checked). */
      checks: { ecfCode: IdCheckResult | null; fideId: IdCheckResult | null };
    }
  | { ok: false; errors: ChessIdErrors };

/**
 * Turns what the user typed into values ready to save: normalised, format-
 * checked, then checked for existence. IDs that are unchanged from `current`
 * aren't re-checked here. ECF failures block saving; FIDE checks remain optional.
 */
export async function prepareChessIds(
  input: { ecfCode: string; fideId: string },
  current: { ecfCode: string | null; fideId: string | null } = { ecfCode: null, fideId: null },
): Promise<PreparedChessIds> {
  const ecfCode = normaliseEcfCode(input.ecfCode);
  const fideId = normaliseFideId(input.fideId);
  const formatErrors = checkChessIdFormats(ecfCode, fideId);
  if (formatErrors.ecfCode || formatErrors.fideId) return { ok: false, errors: formatErrors };

  let ecfFailure: string | null = null;
  const [ecfCheck, fideCheck] = await Promise.all([
    ecfCode && ecfCode !== current.ecfCode ? verifyEcfCode(ecfCode).catch((error: unknown) => {
      ecfFailure = getErrorMessage(error, 'We couldn’t check your ECF code. Please try again.');
      return null;
    }) : null,
    fideId && fideId !== current.fideId ? verifyFideId(fideId).catch(unchecked) : null,
  ]);
  const errors: ChessIdErrors = {
    ecfCode: ecfFailure ?? (ecfCheck?.status === 'notFound' ? 'We couldn’t find a player with that ECF code.'
      : ecfCheck?.status === 'unchecked' ? 'We couldn’t check your ECF code. Please try again.' : null),
    fideId: fideCheck?.status === 'notFound' ? 'We couldn’t find a player with that FIDE ID.' : null,
  };
  if (errors.ecfCode || errors.fideId) return { ok: false, errors };
  return { ok: true, ecfCode: ecfCheck?.status === 'valid' ? ecfCheck.canonicalCode ?? ecfCode : ecfCode,
    fideId, checks: { ecfCode: ecfCheck, fideId: fideCheck } };
}

const unchecked = (): IdCheckResult => ({ status: 'unchecked' });

/** What to tell the user after saving IDs, or null when nothing was checked. */
export function describeIdChecks(checks: { ecfCode: IdCheckResult | null; fideId: IdCheckResult | null }): string | null {
  const results = [checks.ecfCode, checks.fideId].filter((check): check is IdCheckResult => check !== null);
  if (results.length === 0) return null;
  const names = results.flatMap((check) => (check.status === 'valid' && check.name ? [check.name] : []));
  if (names.length > 0) return `Matched to ${[...new Set(names)].join(' and ')}.`;
  if (results.some((check) => check.status === 'unchecked')) return 'Saved. We’ll confirm your IDs once checking is available.';
  return null;
}
