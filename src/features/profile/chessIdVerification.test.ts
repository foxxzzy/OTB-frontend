import { previewEcfIdentity } from '@/features/ecf/ecfRepository';
import type { EcfPreview } from '@/features/ecf/ecfTypes';
import { ApiError } from '@/lib/api/client';
import { verifyEcfCode } from './chessIdVerification';

jest.mock('@/lib/supabase/client', () => ({ supabase: { auth: { getSession: jest.fn() } } }));
jest.mock('@/features/ecf/ecfRepository', () => ({ previewEcfIdentity: jest.fn() }));

afterEach(() => jest.resetAllMocks());

test('ECF existence lookup returns the upstream name and canonical code', async () => {
  jest.mocked(previewEcfIdentity).mockResolvedValue({ identity: { name: 'A Player', ecfCode: '123456J' } } as EcfPreview);
  await expect(verifyEcfCode('123456A')).resolves.toEqual({ status: 'valid', name: 'A Player', canonicalCode: '123456J' });
});

test('missing players become notFound; auth and upstream failures are surfaced', async () => {
  jest.mocked(previewEcfIdentity).mockRejectedValue(new ApiError(404, 'ECF player not found'));
  await expect(verifyEcfCode('123456')).resolves.toEqual({ status: 'notFound' });
  for (const status of [401, 502]) {
    jest.mocked(previewEcfIdentity).mockRejectedValue(new ApiError(status, 'lookup failed'));
    await expect(verifyEcfCode('123456')).rejects.toMatchObject({ status });
  }
});
