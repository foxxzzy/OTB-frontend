import {createSecureSessionStorage} from './secureSessionStorage';

function fixture() {
  const encrypted = new Map<string,string>(), plaintext = new Map<string,string>();
  const secure = {getItem:jest.fn(async (key:string)=>encrypted.get(key) ?? null),setItem:jest.fn(async(key:string,value:string)=>{encrypted.set(key,value);}),removeItem:jest.fn(async(key:string)=>{encrypted.delete(key);})};
  const legacy = {getItem:jest.fn(async (key:string)=>plaintext.get(key) ?? null),setItem:jest.fn(async(key:string,value:string)=>{plaintext.set(key,value);}),removeItem:jest.fn(async(key:string)=>{plaintext.delete(key);})};
  const storage=createSecureSessionStorage(secure,legacy);
  return {encrypted,plaintext,secure,legacy,storage};
}
const key='sb-test-auth-token';
test('existing plaintext sessions migrate intact and survive an adapter restart',async()=>{
  const f=fixture();f.plaintext.set(key,'existing session');
  expect(await f.storage.getItem(key)).toBe('existing session');expect(f.plaintext.has(key)).toBe(false);
  expect(f.legacy.setItem).not.toHaveBeenCalled();
  expect(await createSecureSessionStorage(f.secure,f.legacy).getItem(key)).toBe('existing session');
});
test('large Unicode sessions use small secure-store entries without splitting characters',async()=>{
  const f=fixture(),value=JSON.stringify({access_token:'x'.repeat(5000),user:{name:'♟️🚀é'.repeat(450)}});
  await f.storage.setItem(key,value);expect(await f.storage.getItem(key)).toBe(value);
  for(const stored of f.encrypted.values())expect(Buffer.byteLength(stored,'utf8')).toBeLessThanOrEqual(1600);
  expect(f.plaintext.size).toBe(0);
});
test('secure storage errors never fall back to reading or writing plaintext',async()=>{
  const f=fixture();f.plaintext.set(key,'old session');f.secure.getItem.mockRejectedValueOnce(new Error('Keychain locked'));
  await expect(f.storage.getItem(key)).rejects.toThrow('Keychain locked');expect(f.legacy.getItem).not.toHaveBeenCalled();
  f.secure.setItem.mockRejectedValueOnce(new Error('Keychain unavailable'));
  await expect(f.storage.setItem(key,'new session')).rejects.toThrow('Keychain unavailable');expect(f.legacy.setItem).not.toHaveBeenCalled();
});
test('failed migrations preserve the original session until secure persistence succeeds',async()=>{
  const f=fixture();f.plaintext.set(key,'legacy session');
  f.secure.setItem.mockRejectedValueOnce(new Error('Write failed'));
  await expect(f.storage.getItem(key)).rejects.toThrow('Write failed');expect(f.plaintext.get(key)).toBe('legacy session');
  expect(await f.storage.getItem(key)).toBe('legacy session');expect(f.plaintext.size).toBe(0);
});
test('interrupted refresh does not overwrite the last complete session',async()=>{
  const f=fixture();await f.storage.setItem(key,'old session');
  const write=f.secure.setItem.getMockImplementation()!;
  f.secure.setItem.mockImplementation(async(k,v)=>{if(k.endsWith('.1.1'))throw new Error('Interrupted');await write(k,v);});
  await expect(f.storage.setItem(key,'n'.repeat(1000))).rejects.toThrow('Interrupted');
  const restarted=createSecureSessionStorage(f.secure,f.legacy);expect(await restarted.getItem(key)).toBe('old session');
  expect([...f.encrypted.keys()].some(k=>k.includes('.1.'))).toBe(false);
});
test('a committed refresh cleans up old chunks, and stale plaintext cannot replace it',async()=>{
  const f=fixture();await f.storage.setItem(key,'old');await f.storage.setItem(key,'new');f.plaintext.set(key,'stale');
  expect(await f.storage.getItem(key)).toBe('new');expect(f.plaintext.size).toBe(0);
  expect([...f.encrypted.values()]).not.toContain('old');
});
test('sign-out clears secure and legacy credentials without resurrecting staged sessions',async()=>{
  const f=fixture();await f.storage.setItem(key,'current');f.plaintext.set(key,'legacy');
  f.encrypted.set('otb.session.'+key+'.1','1');f.encrypted.set('otb.session.'+key+'.1.0','staged');
  await f.storage.removeItem(key);expect(f.encrypted.size).toBe(0);expect(f.plaintext.size).toBe(0);
  expect(await f.storage.getItem(key)).toBeNull();
});
test('concurrent writes, refreshes and sign-out are serialized',async()=>{
  const f=fixture();await Promise.all([f.storage.setItem(key,'one'),f.storage.setItem(key,'two'),f.storage.removeItem(key)]);
  expect(await f.storage.getItem(key)).toBeNull();expect(f.encrypted.size).toBe(0);
});
test('missing secure chunks invalidate credentials instead of importing a stale legacy session',async()=>{
  const f=fixture();await f.storage.setItem(key,'current');f.encrypted.delete('otb.session.'+key+'.0.0');f.plaintext.set(key,'stale');
  expect(await f.storage.getItem(key)).toBeNull();expect(f.plaintext.size).toBe(0);expect(f.encrypted.size).toBe(0);
});
test('failed legacy removal surfaces an error and is retried on the next read',async()=>{
  const f=fixture();f.plaintext.set(key,'legacy');f.legacy.removeItem.mockRejectedValueOnce(new Error('Removal failed'));
  await expect(f.storage.getItem(key)).rejects.toThrow('Removal failed');
  expect(await f.storage.getItem(key)).toBe('legacy');expect(f.plaintext.size).toBe(0);
});
test('PKCE verifiers use the same secure migration and deletion path',async()=>{
  const f=fixture(),verifier=key+'-code-verifier';f.plaintext.set(verifier,'verifier/PASSWORD_RECOVERY');
  expect(await f.storage.getItem(verifier)).toBe('verifier/PASSWORD_RECOVERY');await f.storage.removeItem(verifier);
  expect(f.encrypted.size).toBe(0);expect(f.plaintext.size).toBe(0);
});
test('oversized values cannot damage an existing session and queue errors do not block later writes',async()=>{
  const f=fixture();await f.storage.setItem(key,'current');await expect(f.storage.setItem(key,'x'.repeat(51201))).rejects.toThrow('too large');
  expect(await f.storage.getItem(key)).toBe('current');await f.storage.setItem(key,'replacement');expect(await f.storage.getItem(key)).toBe('replacement');
});
