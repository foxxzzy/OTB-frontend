import { previewEcfIdentity } from '@/features/ecf/ecfRepository';
import { ApiError } from '@/lib/api/client';

export type IdCheckResult =
  /** The ID exists; `name` is the registered player's name when the API gives it. */
  | { status: 'valid'; name: string | null; canonicalCode?: string }
  /** The API answered and the ID doesn't exist. */
  | { status: 'notFound' }
  /** No check was possible (not connected yet, offline, service down). The ID is kept, unverified. */
  | { status: 'unchecked' };

/** `code` is already normalised and format-checked (see chessIds.ts). */
export async function verifyEcfCode(code: string): Promise<IdCheckResult> {
  try {
    const { identity } = await previewEcfIdentity(code);
    return { status: 'valid', name: identity.name, canonicalCode: identity.ecfCode };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { status: 'notFound' };
    throw error;
  }
}

/** `id` is already normalised and format-checked (see chessIds.ts). */
export async function verifyFideId(id: string): Promise<IdCheckResult> {
  void id;
  return { status: 'unchecked' };
}
