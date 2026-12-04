// Web version of shareFile.ts: downloads the file.

import type { TextFile } from './shareFile';

export type { TextFile } from './shareFile';

export async function shareTextFile({ name, content, mimeType }: TextFile): Promise<void> {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
