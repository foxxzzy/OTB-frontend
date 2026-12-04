import Constants from 'expo-constants';

import releaseSource from '../../../third_party/licensing/release-source.json';
import notices from './notices.generated.json';

export interface LicenceEntry {
  id: string;
  name: string;
  purpose: string;
  version?: string;
  spdx: string;
  group: 'core' | 'additional';
  attribution: string;
  texts: string[];
  projectUrl?: string;
  implementationUrl?: string;
  noticeNote?: string;
}

export const licenceEntries = notices.entries as LicenceEntry[];
export const licenceTexts: Readonly<Record<string, string>> = notices.texts;
export const coreLicences = ['chessground', 'stockfish', 'chess-openings'].map(id => licenceEntries.find(entry => entry.id === id)!);
export const appVersion = Constants.nativeAppVersion ?? Constants.expoConfig?.version ?? 'Development';

interface SourceLink { version: string | null; url: string | null; verified: boolean }

/** A project home page is never a fallback for release-specific corresponding source. */
export function verifiedSourceUrl(source: SourceLink, version: string): string | undefined {
  if (!source.verified || source.version !== version || !source.url) return undefined;
  try {
    const url = new URL(source.url);
    if (url.protocol !== 'https:' || url.username || url.password || /(?:example\.|localhost|\.invalid|OWNER|REPOSITORY)/i.test(url.hostname + url.pathname)) return undefined;
    return url.href;
  } catch { return undefined; }
}

export const frontendSourceUrl = verifiedSourceUrl(releaseSource.frontend, appVersion);
export const stockfishSourceUrl = verifiedSourceUrl(releaseSource.stockfish, '18.0.8');
export const frontendLicenceApproved = releaseSource.frontendLicenseApproved;
export const sourceRepositoryUrl = 'https://github.com/foxxzzy/OTB-frontend';
