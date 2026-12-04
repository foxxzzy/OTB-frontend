import contact from '@/config/contact.json';
import generated from './documents.generated.json';

export type LegalDocumentId = 'privacy' | 'terms' | 'children' | 'deletion' | 'support';
export type LegalInline = {type: 'text' | 'strong'; text: string} | {type: 'link'; text: string; href: string; strong?: boolean};
export type LegalBlock =
  | {type: 'heading'; level: number; text: string; id: string}
  | {type: 'paragraph'; children: LegalInline[]}
  | {type: 'list'; ordered: boolean; start: number; items: LegalInline[][]}
  | {type: 'table'; headers: LegalInline[][]; rows: LegalInline[][][]};
export interface LegalDocument {
  id: LegalDocumentId;
  path: string;
  title: string;
  blocks: LegalBlock[];
  version: string;
  effectiveDate: string | null;
  metadata: string;
  approved: boolean;
  contentSha256: string;
}
export const SUPPORT_EMAIL = contact.supportEmail;
export const legalDocuments = generated.documents as LegalDocument[];
export const legalPublicationReady = generated.publicationReady;
const configuredPublicBase = generated.publicBaseUrl as string | null;
export function supportMailto(subject?: string) {
  return `mailto:${SUPPORT_EMAIL}${subject ? '?subject='+encodeURIComponent(subject) : ''}`;
}
export function publicLegalUrl(id: LegalDocumentId): string | undefined {
  if (!legalPublicationReady || !configuredPublicBase) return undefined;
  const doc = legalDocuments.find(item => item.id === id);
  return doc?.approved ? configuredPublicBase.replace(/\/$/, '') + doc.path + '/' : undefined;
}
export function legalLinkTarget(href: string): {documentId: LegalDocumentId; anchor?: string} | undefined {
  const [pathname, anchor] = href.split('#');
  const doc = legalDocuments.find(item => item.path === pathname);
  return doc ? {documentId: doc.id, ...(anchor ? {anchor} : {})} : undefined;
}
