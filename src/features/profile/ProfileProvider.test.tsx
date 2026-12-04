import { useContext, type ReactElement } from 'react';

import { useAuth } from '@/features/auth/useAuth';
import type { AuthContextValue } from '@/features/auth/authTypes';
import { getMyEcfSummary, getMyEcfHistory } from '@/features/ecf/ecfRepository';
import type { EcfSummary } from '@/features/ecf/ecfTypes';
import { DataAccessError } from '@/lib/supabase/dataErrors';

import { ProfileContext, ProfileProvider, type ProfileContextValue } from './ProfileProvider';
import { getMyProfile } from './profileRepository';
import { saveProfileSettings } from './profileSettingsService';
import type { Profile } from './profileTypes';

jest.mock('@/features/auth/useAuth', () => ({ useAuth: jest.fn() }));
jest.mock('@/features/ecf/ecfRepository', () => ({ getMyEcfSummary: jest.fn(), getMyEcfHistory: jest.fn() }));
jest.mock('./profileRepository', () => ({ getMyProfile: jest.fn() }));
jest.mock('./profileSettingsService', () => ({ saveProfileSettings: jest.fn() }));

type Renderer = { update: (element: ReactElement) => void; unmount: () => void };
const { create, act } = jest.requireActual<{
  create: (element: ReactElement) => Renderer;
  act: (callback: () => void | Promise<void>) => Promise<void>;
}>('react-test-renderer');

const profile: Profile = {
  id: 'first-user', playerId: 'first-player', username: 'first', displayName: 'First User',
  ecfCode: '123456A', fideId: null,  notificationsEnabled: false,
};
const summary: EcfSummary = {
  identity: { ecfCode: '123456A', name: 'Chess Player', memberNumber: null,
    membershipCategory: null, membershipDueDate: null, fideId: null, title: null,
    federation: null, lastGameDate: null, primaryClub: null, clubs: [] },
  rating: { domain: 'standard', currentRating: 1842, previousRating: 1826, change: 16,
    effectiveDate: '2026-10-01', history: [] },
  historyComplete: true,
};
let captured: ProfileContextValue | null;
let renderer: Renderer | undefined;
function Capture() {
  captured = useContext(ProfileContext);
  return null;
}
function current() {
  if (!captured) throw new Error('Profile context not mounted');
  return captured;
}
const tree = () => <ProfileProvider><Capture /></ProfileProvider>;

beforeEach(() => {
  jest.resetAllMocks();
  captured = null;
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.mocked(useAuth).mockReturnValue({ state: { status: 'signedIn', user: { id: profile.id } } } as AuthContextValue);
  jest.mocked(getMyProfile).mockResolvedValue(profile);
  jest.mocked(getMyEcfSummary).mockResolvedValue(summary);
});

afterEach(async () => {
  await act(() => renderer?.unmount());
  renderer = undefined;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

async function mount() {
  await act(async () => { renderer = create(tree()); });
}

test('queued history polls stored data, updates the graph, and stops when complete', async () => {
  jest.useFakeTimers();
  jest.mocked(getMyEcfSummary).mockResolvedValue({ ...summary, historyComplete: false, historySync: 'queued' });
  jest.mocked(getMyEcfHistory).mockResolvedValue({ rating: { ...summary.rating, previousRating: 1700, change: 100 }, historyComplete: true, historySync: 'complete' });
  await mount();
  await act(async () => { await current().reloadEcf(); });
  await act(async () => { jest.advanceTimersByTime(30_000); });
  expect(getMyEcfHistory).toHaveBeenCalledTimes(1);
  expect(getMyEcfSummary).toHaveBeenCalledTimes(1);
  expect(current().ecfState).toMatchObject({ status: 'ready', summary: { historyComplete: true, rating: { change: 100 } } });
  await act(async () => { jest.advanceTimersByTime(60_000); });
  expect(getMyEcfHistory).toHaveBeenCalledTimes(1);
});

test('transient history polling failure keeps the current rating and retries', async () => {
  jest.useFakeTimers();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.mocked(getMyEcfSummary).mockResolvedValue({ ...summary, historyComplete: false, historySync: 'running' });
  jest.mocked(getMyEcfHistory).mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ rating: summary.rating, historyComplete: true, historySync: 'complete' });
  await mount();
  await act(async () => { await current().reloadEcf(); });
  await act(async () => { jest.advanceTimersByTime(30_000); });
  expect(current().ecfState).toMatchObject({ status: 'ready', summary: { historyComplete: false } });
  await act(async () => { jest.advanceTimersByTime(30_000); });
  expect(current().ecfState).toMatchObject({ status: 'ready', summary: { historyComplete: true } });
});

test('exhausted background retries stop polling until the user retries connecting', async () => {
  jest.useFakeTimers();
  jest.mocked(getMyEcfSummary).mockResolvedValue({ ...summary, historyComplete: false, historySync: 'failed' });
  await mount();
  await act(async () => { await current().reloadEcf(); });
  await act(async () => { jest.advanceTimersByTime(60_000); });
  expect(getMyEcfHistory).not.toHaveBeenCalled();
});

test('sign-out cancels history polling', async () => {
  jest.useFakeTimers();
  jest.mocked(getMyEcfSummary).mockResolvedValue({ ...summary, historyComplete: false, historySync: 'queued' });
  await mount();
  await act(async () => { await current().reloadEcf(); });
  jest.mocked(useAuth).mockReturnValue({ state: { status: 'signedOut' } } as AuthContextValue);
  await act(async () => { renderer?.update(tree()); });
  await act(async () => { jest.advanceTimersByTime(60_000); });
  expect(getMyEcfHistory).not.toHaveBeenCalled();
});

test('simultaneous Home/Profile refreshes share one request and recent data', async () => {
  let resolve!: (value: EcfSummary) => void;
  jest.mocked(getMyEcfSummary).mockReturnValue(new Promise(done => { resolve = done; }));
  await mount();
  let first!: Promise<void>;
  let second!: Promise<void>;
  await act(() => { first = current().reloadEcf(); second = current().reloadEcf(); });
  expect(getMyEcfSummary).toHaveBeenCalledTimes(1);
  await act(async () => { resolve(summary); await Promise.all([first, second]); });
  expect(current().ecfState).toEqual({ status: 'ready', summary });
  await act(async () => { await current().reloadEcf(); });
  expect(getMyEcfSummary).toHaveBeenCalledTimes(1);
});

test('successful connection immediately seeds the shared rating state without fetching it again', async () => {
  await mount();
  const linked = { ...profile, playerId: 'new-player', ecfCode: '654321B' };
  const connected = { ...summary, identity: { ...summary.identity, ecfCode: '654321B' } };
  jest.mocked(saveProfileSettings).mockResolvedValue({ profile: linked, ecf: connected });
  await act(async () => { expect(await current().updateSettings({ ecfCode: '654321B' })).toEqual({ ok: true, profile: linked }); });
  expect(current().ecfState).toEqual({ status: 'ready', summary: connected });
  await act(async () => { await current().reloadEcf(); });
  expect(getMyEcfSummary).not.toHaveBeenCalled();
});

test('a response started under the previous account cannot populate the new account', async () => {
  let resolve!: (value: EcfSummary) => void;
  jest.mocked(getMyEcfSummary).mockReturnValue(new Promise(done => { resolve = done; }));
  await mount();
  let pending!: Promise<void>;
  await act(() => { pending = current().reloadEcf(); });
  const nextProfile = { ...profile, id: 'second-user', playerId: 'second-player' };
  jest.mocked(useAuth).mockReturnValue({ state: { status: 'signedIn', user: { id: 'second-user' } } } as AuthContextValue);
  jest.mocked(getMyProfile).mockResolvedValue(nextProfile);
  await act(async () => { renderer?.update(tree()); });
  await act(async () => { resolve(summary); await pending; });
  expect(current().state).toEqual({ status: 'ready', profile: nextProfile });
  expect(current().ecfState).toEqual({ status: 'loading' });
});

test('sign-out clears the previous account rating and profile', async () => {
  await mount();
  await act(async () => { await current().reloadEcf(); });
  jest.mocked(useAuth).mockReturnValue({ state: { status: 'signedOut' } } as AuthContextValue);
  await act(async () => { renderer?.update(tree()); });
  expect(current().state).toEqual({ status: 'signedOut' });
  expect(current().ecfState).toEqual({ status: 'unlinked' });
});

test('an upstream error remains distinct from unlinked and explicit retry reloads', async () => {
  await mount();
  jest.mocked(getMyEcfSummary).mockRejectedValue(new DataAccessError('ECF is unavailable'));
  await act(async () => { await current().reloadEcf(); });
  expect(current().ecfState).toMatchObject({ status: 'error', message: 'ECF is unavailable' });
  jest.mocked(getMyEcfSummary).mockResolvedValue(summary);
  await act(async () => { await current().reloadEcf(true); });
  expect(current().ecfState).toEqual({ status: 'ready', summary });
});

test('a previous identity refresh cannot overwrite a newly connected identity', async () => {
  let resolve!: (value: EcfSummary) => void;
  jest.mocked(getMyEcfSummary).mockReturnValue(new Promise(done => { resolve = done; }));
  await mount();
  let pending!: Promise<void>;
  await act(() => { pending = current().reloadEcf(); });
  const connected = { ...summary, identity: { ...summary.identity, ecfCode: '654321B' } };
  jest.mocked(saveProfileSettings).mockResolvedValue({ profile: { ...profile, playerId: 'new-player', ecfCode: '654321B' }, ecf: connected });
  await act(async () => { await current().updateSettings({ ecfCode: '654321B' }); });
  await act(async () => { resolve(summary); await pending; });
  expect(current().ecfState).toEqual({ status: 'ready', summary: connected });
});

test('clearing a connection clears cached rating state', async () => {
  await mount();
  await act(async () => { await current().reloadEcf(); });
  jest.mocked(saveProfileSettings).mockResolvedValue({ profile: { ...profile, playerId: null, ecfCode: null }, ecf: null });
  await act(async () => { await current().updateSettings({ ecfCode: null }); });
  expect(current().ecfState).toEqual({ status: 'unlinked' });
});

test('legacy self-entered codes without a linked player do not produce a fake rating or silently claim', async () => {
  jest.mocked(getMyProfile).mockResolvedValue({ ...profile, playerId: null });
  await mount();
  await act(async () => { await current().reloadEcf(); });
  expect(current().ecfState).toEqual({ status: 'unlinked' });
  expect(getMyEcfSummary).not.toHaveBeenCalled();
  expect(saveProfileSettings).not.toHaveBeenCalled();
});
