import { claimEcfIdentity, disconnectEcfIdentity } from '@/features/ecf/ecfRepository';
import type { EcfSummary } from '@/features/ecf/ecfTypes';

import { updateMyProfileSettings } from './profileRepository';
import type { Profile, ProfileSettingsUpdate } from './profileTypes';

export async function saveProfileSettings(update: ProfileSettingsUpdate, current: Profile) {
  let ecf: EcfSummary | null | undefined;
  const changes = { ...update };
  if (changes.ecfCode) {
    ecf = await claimEcfIdentity(changes.ecfCode);
    changes.ecfCode = ecf.identity.ecfCode;
  } else if (changes.ecfCode === null) {
    if (current.playerId) await disconnectEcfIdentity();
    ecf = null;
  }
  const profile = await updateMyProfileSettings(changes, current.id);
  return { profile, ecf };
}
