// Hands a generated text file (PGN, CSV) to the system share sheet so the
// user can save it to Files, email it, or open it in a chess app.
// The web build uses shareFile.web.ts (a download) instead.

import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export interface TextFile {
  name: string;
  content: string;
  mimeType: string;
  /** iOS uniform type identifier, e.g. "public.comma-separated-values-text". */
  uti?: string;
  /** Remove a sensitive temporary file as soon as the native share sheet closes. */
  cleanupAfterSharing?: boolean;
}

/** Resolves once the share sheet closes; throws if sharing isn't possible. */
export async function shareTextFile({ name, content, mimeType, uti, cleanupAfterSharing = false }: TextFile): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing isn’t available on this device.');
  // Sensitive exports are removed immediately; ordinary game exports keep the existing cache behaviour.
  const file = new File(Paths.cache, name);
  try {
    file.create({ overwrite: true });
    file.write(content);
    await Sharing.shareAsync(file.uri, { mimeType, UTI: uti, dialogTitle: name });
  }
  finally {if(cleanupAfterSharing&&file.exists)file.delete();}
}
