import { apiRequest, ApiError } from '@/lib/api/client';
import { claimEcfIdentity, disconnectEcfIdentity, getMyEcfSummary, previewEcfIdentity } from './ecfRepository';

jest.mock('@/lib/supabase/client', () => ({ supabase: { auth: { getSession: jest.fn() } } }));
jest.mock('@/lib/api/client', () => ({ ...jest.requireActual('@/lib/api/client'), apiRequest: jest.fn() }));

beforeEach(() => jest.mocked(apiRequest).mockReset());

test('preview, claim and disconnect use the expected protected endpoints', async () => {
  await previewEcfIdentity('123456A');
  expect(apiRequest).toHaveBeenLastCalledWith('/ecf/player/123456A',{signal:undefined});
  await claimEcfIdentity('123456A');
  expect(apiRequest).toHaveBeenLastCalledWith('/me/ecf/claim', { method: 'POST', body: { ecfCode: '123456A' } });
  await disconnectEcfIdentity();
  expect(apiRequest).toHaveBeenLastCalledWith('/me/ecf', { method: 'DELETE' });
});

test('GET me treats only 404 as the unlinked state', async () => {
  jest.mocked(apiRequest).mockRejectedValue(new ApiError(404, 'No linked ECF identity'));
  await expect(getMyEcfSummary()).resolves.toBeNull();
  jest.mocked(apiRequest).mockRejectedValue(new ApiError(502, 'ECF upstream unavailable'));
  await expect(getMyEcfSummary()).rejects.toMatchObject({ status: 502 });
});

test('explicit retry queues a refresh while ordinary loads use the cached GET', async () => {
  jest.mocked(apiRequest).mockResolvedValue({ identity: {}, rating: {} });
  await getMyEcfSummary(true);
  expect(apiRequest).toHaveBeenLastCalledWith('/me/ecf/refresh', { method: 'POST',signal:undefined });
  await getMyEcfSummary();
  expect(apiRequest).toHaveBeenLastCalledWith('/me/ecf',{signal:undefined});
});
