import * as verification from './chessIdVerification';
import { checkChessIdFormats, normaliseEcfCode, normaliseFideId, prepareChessIds } from './chessIds';

jest.mock('@/lib/supabase/client', () => ({ supabase: { auth: { getSession: jest.fn() } } }));

describe('normalising', () => {
  it('tidies what the user typed', () => {
    expect(normaliseEcfCode(' 123456a ')).toBe('123456A');
    expect(normaliseEcfCode('   ')).toBeNull();
    expect(normaliseFideId('4 001 234')).toBe('4001234');
    expect(normaliseFideId('')).toBeNull();
  });
});

describe('checkChessIdFormats', () => {
  it('accepts valid formats and missing IDs', () => {
    expect(checkChessIdFormats('123456A', '400123456')).toEqual({ ecfCode: null, fideId: null });
    expect(checkChessIdFormats('123456', null).ecfCode).toBeNull();
    expect(checkChessIdFormats('123456L', null).ecfCode).toBeNull();
    expect(checkChessIdFormats(null, null)).toEqual({ ecfCode: null, fideId: null });
  });

  it('rejects membership numbers and non-numeric FIDE IDs', () => {
    expect(checkChessIdFormats('ME012345', null).ecfCode).toContain('six digits');
    expect(checkChessIdFormats('123456M', null).ecfCode).not.toBeNull();
    expect(checkChessIdFormats(normaliseEcfCode('123456 a'), null).ecfCode).not.toBeNull();
    expect(checkChessIdFormats(null, '40A12').fideId).toBe('FIDE IDs are numbers only.');
  });
});

describe('prepareChessIds', () => {
  afterEach(() => jest.restoreAllMocks());

  it('keeps FIDE IDs while FIDE checking is unavailable', async () => {
    await expect(prepareChessIds({ ecfCode: '', fideId: '123' })).resolves.toEqual({
      ok: true,
      ecfCode: null,
      fideId: '123',
      checks: { ecfCode: null, fideId: { status: 'unchecked' } },
    });
  });

  it('refuses an ID the service says doesn’t exist', async () => {
    jest.spyOn(verification, 'verifyFideId').mockResolvedValue({ status: 'notFound' });
    const result = await prepareChessIds({ ecfCode: '', fideId: '123' });
    expect(result).toEqual({ ok: false, errors: { ecfCode: null, fideId: 'We couldn’t find a player with that FIDE ID.' } });
  });

  it('passes on the matched name, and doesn’t re-check unchanged IDs', async () => {
    const ecf = jest.spyOn(verification, 'verifyEcfCode').mockResolvedValue({ status: 'valid', name: 'Jane Smith' });
    const result = await prepareChessIds({ ecfCode: '123456A', fideId: '' }, { ecfCode: null, fideId: null });
    expect(result.ok && result.checks.ecfCode).toEqual({ status: 'valid', name: 'Jane Smith' });

    ecf.mockClear();
    await prepareChessIds({ ecfCode: '123456A', fideId: '' }, { ecfCode: '123456A', fideId: null });
    expect(ecf).not.toHaveBeenCalled();
  });

  it('blocks saving an ECF code when the lookup fails', async () => {
    jest.spyOn(verification, 'verifyEcfCode').mockRejectedValue(new Error('offline'));
    const result = await prepareChessIds({ ecfCode: '123456A', fideId: '' });
    expect(result).toEqual({ ok: false, errors: { ecfCode: 'We couldn’t check your ECF code. Please try again.', fideId: null } });
  });

  it('uses the canonical ECF suffix returned by lookup', async () => {
    jest.spyOn(verification, 'verifyEcfCode').mockResolvedValue({ status: 'valid', name: 'A Player', canonicalCode: '123456J' });
    const result = await prepareChessIds({ ecfCode: '123456a', fideId: '' });
    expect(result.ok && result.ecfCode).toBe('123456J');
  });

  it('refuses missing ECF identities and unavailable checks', async () => {
    const lookup = jest.spyOn(verification, 'verifyEcfCode').mockResolvedValue({ status: 'notFound' });
    expect(await prepareChessIds({ ecfCode: '123456', fideId: '' })).toEqual({
      ok: false, errors: { ecfCode: 'We couldn’t find a player with that ECF code.', fideId: null },
    });
    lookup.mockResolvedValue({ status: 'unchecked' });
    expect((await prepareChessIds({ ecfCode: '123456', fideId: '' })).ok).toBe(false);
  });

  it('reports format errors before any check', async () => {
    const ecf = jest.spyOn(verification, 'verifyEcfCode');
    const result = await prepareChessIds({ ecfCode: 'ME012345', fideId: '' });
    expect(result.ok).toBe(false);
    expect(ecf).not.toHaveBeenCalled();
  });
});
