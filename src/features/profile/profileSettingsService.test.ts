import { claimEcfIdentity, disconnectEcfIdentity } from '@/features/ecf/ecfRepository';
import type { EcfSummary } from '@/features/ecf/ecfTypes';
import { updateMyProfileSettings } from './profileRepository';
import { saveProfileSettings } from './profileSettingsService';
import type { Profile } from './profileTypes';

jest.mock('@/features/ecf/ecfRepository', () => ({ claimEcfIdentity: jest.fn(), disconnectEcfIdentity: jest.fn() }));
jest.mock('./profileRepository', () => ({ updateMyProfileSettings: jest.fn() }));

const current: Profile = {
  id: 'authenticated-user', playerId: null, username: 'a_player', displayName: 'App Name',
  ecfCode: null, fideId: null,  notificationsEnabled: false,
};
const summary = { identity: { ecfCode: '123456J', name: 'Chess Name' } } as EcfSummary;

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(claimEcfIdentity).mockResolvedValue(summary);
  jest.mocked(updateMyProfileSettings).mockResolvedValue({ ...current, playerId: 'linked-player', ecfCode: '123456J' });
});

test('onboarding finishes with history still queued, using the canonical ECF code', async () => {
  jest.mocked(claimEcfIdentity).mockResolvedValue({ ...summary, historyComplete: false, historySync: 'queued' });
  const saved = await saveProfileSettings({ username: 'a_player', displayName: 'App Name', ecfCode: '123456A', fideId: '123' }, current);
  expect(claimEcfIdentity).toHaveBeenCalledWith('123456A');
  expect(updateMyProfileSettings).toHaveBeenCalledWith({ username: 'a_player', displayName: 'App Name', ecfCode: '123456J', fideId: '123' }, current.id);
  expect(jest.mocked(claimEcfIdentity).mock.invocationCallOrder[0]).toBeLessThan(jest.mocked(updateMyProfileSettings).mock.invocationCallOrder[0]);
  expect(saved.ecf).toMatchObject({ historyComplete: false, historySync: 'queued' });
});

test('a failed claim prevents profile IDs from being saved', async () => {
  jest.mocked(claimEcfIdentity).mockRejectedValue(new Error('conflict'));
  await expect(saveProfileSettings({ ecfCode: '123456A' }, current)).rejects.toThrow();
  expect(updateMyProfileSettings).not.toHaveBeenCalled();
});

test('clearing a linked code disconnects via the BFF without deleting rating history', async () => {
  const saved = await saveProfileSettings({ ecfCode: null, fideId: '123' }, { ...current, playerId: 'old-player' });
  expect(disconnectEcfIdentity).toHaveBeenCalledTimes(1);
  expect(updateMyProfileSettings).toHaveBeenCalledWith({ ecfCode: null, fideId: '123' }, current.id);
  expect(saved.ecf).toBeNull();
});

test('saving unchanged empty legacy references does not invoke a disconnect; onboarding separately requires ECF', async () => {
  await saveProfileSettings({ ecfCode: null, fideId: null }, current);
  expect(claimEcfIdentity).not.toHaveBeenCalled();
  expect(disconnectEcfIdentity).not.toHaveBeenCalled();
});

test('unrelated preferences do not trigger ECF requests', async () => {
  const saved = await saveProfileSettings({ notificationsEnabled: true }, current);
  expect(claimEcfIdentity).not.toHaveBeenCalled();
  expect(disconnectEcfIdentity).not.toHaveBeenCalled();
  expect(saved.ecf).toBeUndefined();
});
