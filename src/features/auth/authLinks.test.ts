import { parseAuthCallback } from './authLinks';

jest.mock('expo-linking', () => ({ createURL: (path: string) => `otb://${path}` }));

describe('parseAuthCallback', () => {
  it('rejects injected implicit sessions, including on an otherwise valid callback', () => {
    expect(parseAuthCallback('otb://reset-password#access_token=a.b.c&refresh_token=r1&type=recovery')).toMatchObject({kind:'error'});
    expect(parseAuthCallback('otb://?access_token=a.b.c&refresh_token=r1')).toMatchObject({kind:'error'});
  });

  it('reads a PKCE code from the query', () => {
    expect(parseAuthCallback('otb://reset-password?code=xyz')).toEqual({ kind: 'code', code: 'xyz' });
    expect(parseAuthCallback('https://app.example/reset-password?code=xyz',['https://app.example/reset-password'])).toEqual({kind:'code',code:'xyz'});
  });

  it('reports errors, e.g. an expired link', () => {
    expect(parseAuthCallback('otb://reset-password#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired')).toEqual({
      kind: 'error',
      message: 'Email link is invalid or has expired',
    });
  });

  it('ignores ordinary links', () => {
    expect(parseAuthCallback('otb://games/123')).toBeNull();
    expect(parseAuthCallback('https://app.example/settings?tab=1')).toBeNull();
  });
  it.each(['https://evil.example/reset-password?code=xyz','otb://games/123?code=xyz','otb://reset-password.evil?code=xyz','otb://user@reset-password?code=xyz','javascript:alert(1)?code=xyz'])('rejects foreign origins and unrelated routes: %s',url=>{
    expect(parseAuthCallback(url)).toBeNull();
  });
  it('binds Expo Go callbacks to the exact host, port and /--/ callback path',()=>{
    const destinations=['exp://192.0.2.1:8081/--/reset-password'];
    expect(parseAuthCallback(destinations[0]+'?code=xyz',destinations)).toMatchObject({kind:'code'});
    expect(parseAuthCallback('exp://192.0.2.2:8081/--/reset-password?code=xyz',destinations)).toBeNull();
    expect(parseAuthCallback('exp://192.0.2.1:8081/reset-password?code=xyz',destinations)).toBeNull();
  });
  it('rejects duplicate and oversized codes',()=>{
    expect(parseAuthCallback('otb://?code=one&code=two')).toBeNull();
    expect(parseAuthCallback('otb://?code='+'x'.repeat(2049))).toBeNull();
  });
});
