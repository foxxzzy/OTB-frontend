interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

// SecureStore values must stay small even when a session includes large JWTs
// or Unicode profile metadata. 400 codepoints occupy at most 1,600 UTF-8 bytes.
const CHUNK_CHARACTERS = 400;
const MAX_CHUNKS = 128;

/** Native auth storage. All credential bytes live in the OS secure store.
 * Two slots let refreshes commit a complete session with one pointer write.
 * Legacy AsyncStorage is removed only after secure migration succeeds.
 */
export function createSecureSessionStorage(secure: KeyValueStorage, legacy: KeyValueStorage): KeyValueStorage {
  let queue: Promise<unknown> = Promise.resolve();
  const serial = <T>(operation: () => Promise<T>): Promise<T> => {
    const result = queue.then(operation);
    queue = result.catch(() => undefined);
    return result;
  };
  function rootKey(key: string) {
    if (!/^[A-Za-z0-9._-]{1,200}$/.test(key)) throw new Error('Invalid auth storage key');
    return `otb.session.${key}`;
  }
  const slotKey = (root: string, slot: number) => `${root}.${slot}`;
  function count(raw: string | null): number | null {
    const n = Number(raw);
    return raw !== null && Number.isInteger(n) && n >= 1 && n <= MAX_CHUNKS ? n : null;
  }
  async function clearSlot(root: string, slot: number) {
    const base = slotKey(root, slot), raw = await secure.getItem(base);
    if (raw === null) return;
    // Corrupted metadata must not leave credential fragments behind.
    for (let i = 0; i < (count(raw) ?? MAX_CHUNKS); i++) await secure.removeItem(`${base}.${i}`);
    await secure.removeItem(base);
  }
  async function discard(key: string, root: string) {
    // Remove plaintext first so a restart cannot migrate an old session back.
    await legacy.removeItem(key);
    await secure.removeItem(root);
    await clearSlot(root, 0);
    await clearSlot(root, 1);
  }
  async function readSlot(root: string, slot: number): Promise<string | null> {
    const base = slotKey(root, slot), size = count(await secure.getItem(base));
    if (size === null) return null;
    const chunks: string[] = [];
    for (let i = 0; i < size; i++) {
      const chunk = await secure.getItem(`${base}.${i}`);
      if (chunk === null) return null;
      chunks.push(chunk);
    }
    return chunks.join('');
  }
  async function write(key: string, root: string, value: string) {
    const characters = Array.from(value);
    if (characters.length > CHUNK_CHARACTERS * MAX_CHUNKS) throw new Error('Auth session is too large to store securely');
    const chunks: string[] = [];
    for (let i = 0; i < characters.length; i += CHUNK_CHARACTERS) chunks.push(characters.slice(i, i + CHUNK_CHARACTERS).join(''));
    if (!chunks.length) chunks.push('');
    const previous = await secure.getItem(root), slot = previous === '0' ? 1 : 0, base = slotKey(root, slot);
    await clearSlot(root, slot);
    // Track staged chunks before writing them, so interrupted writes can be cleaned.
    await secure.setItem(base, String(chunks.length));
    for (let i = 0; i < chunks.length; i++) await secure.setItem(`${base}.${i}`, chunks[i]);
    if (await readSlot(root, slot) !== value) throw new Error('Could not verify secure auth storage');
    await secure.setItem(root, String(slot));
    await legacy.removeItem(key);
    await clearSlot(root, slot === 0 ? 1 : 0);
  }
  return {
    getItem: key => serial(async () => {
      const root = rootKey(key), pointer = await secure.getItem(root);
      if (pointer === null) {
        const existing = await legacy.getItem(key);
        if (existing !== null) { await write(key, root, existing); return existing; }
        await clearSlot(root, 0); await clearSlot(root, 1);
        return null;
      }
      const value = pointer === '0' || pointer === '1' ? await readSlot(root, Number(pointer)) : null;
      if (value === null) { await discard(key, root); return null; }
      await legacy.removeItem(key);
      await clearSlot(root, pointer === '0' ? 1 : 0);
      return value;
    }),
    setItem: (key, value) => serial(() => write(key, rootKey(key), value)),
    removeItem: key => serial(() => discard(key, rootKey(key))),
  };
}
