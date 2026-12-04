jest.mock('../../../third_party/licensing/release-source.json',()=>({frontend:{version:null,url:null,verified:false},stockfish:{version:'18.0.8',url:null,verified:false},frontendLicenseApproved:false}));
import {coreLicences, frontendSourceUrl, licenceEntries, licenceTexts, stockfishSourceUrl, verifiedSourceUrl} from './catalogue';

test('core component licences and attribution are independent and accurate', () => {
  expect(coreLicences.map(entry => [entry.name, entry.spdx])).toEqual([
    ['Chessground', 'GPL-3.0-or-later'], ['Stockfish', 'GPL-3.0'], ['Lichess Chess Openings', 'CC0-1.0'],
  ]);
  expect(licenceEntries.find(entry => entry.id === 'cburnett')?.attribution).toContain('Colin M. L. Burnett');
  expect(licenceEntries.find(entry => entry.id === 'nnue')?.spdx).toBe('CC0-1.0');
  for (const entry of licenceEntries) for (const ref of entry.texts) expect(licenceTexts[ref].length).toBeGreaterThan(100);
  for (const entry of licenceEntries) if (entry.projectUrl) expect(entry.projectUrl).toMatch(/^https:\/\//);
});

test('release links require the installed version, explicit verification and real HTTPS destinations', () => {
  const release = {version: '1.0.0', verified: true, url: 'https://github.com/otb-release/frontend/releases/tag/v1.0.0'};
  expect(verifiedSourceUrl(release, '1.0.0')).toBe(release.url);
  expect(verifiedSourceUrl(release, '1.0.1')).toBeUndefined();
  expect(verifiedSourceUrl({...release, verified: false}, '1.0.0')).toBeUndefined();
  for (const url of ['https://example.com/release', 'http://github.com/source', 'https://user:secret@github.com/source', 'https://github.com/OWNER/REPOSITORY', 'not a URL', null]) expect(verifiedSourceUrl({...release, url}, '1.0.0')).toBeUndefined();
});

test('unconfigured public source URLs are not replaced with project or development repositories', () => {
  // Current release configuration is deliberately pending. Never invent a source download.
  expect(frontendSourceUrl).toBeUndefined();
  expect(stockfishSourceUrl).toBeUndefined();
});
