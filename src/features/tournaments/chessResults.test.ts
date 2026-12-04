import { chessResultsEmbedUrl, isChessResultsUrl, normalizeChessResultsUrl } from './chessResults';

test('official tournament links are normalized and retain the official server node', () => {
  expect(normalizeChessResultsUrl('  http://s3.chess-results.com/tnr1445162.aspx?SNode=S0&lan=5&art=2&rd=3#pairings  '))
    .toBe('https://s3.chess-results.com/tnr1445162.aspx?SNode=S0');
  expect(normalizeChessResultsUrl('')).toBeNull();
  expect(normalizeChessResultsUrl('https://chess-results.com/tnr12353.aspx')).toBe('https://chess-results.com/tnr12353.aspx');
});

test.each([
  'javascript:alert(1)', 'https://evil.test/tnr123.aspx', 'https://chess-results.com.evil.test/tnr123.aspx',
  'https://chess-results.com@evil.test/tnr123.aspx', 'https://evil.test@chess-results.com/tnr123.aspx',
  'https://chess-results.com:444/tnr123.aspx', 'https://chess-results.com/FAQ.aspx',
])('rejects unsafe or non-tournament links: %s', value => {
  expect(() => normalizeChessResultsUrl(value)).toThrow();
});

test('embedded results use the documented official view and leave list selection to the publisher', () => {
  const url = new URL(chessResultsEmbedUrl('https://s3.chess-results.com/tnr1445162.aspx'));
  expect(url.hostname).toBe('s3.chess-results.com');
  expect(url.searchParams.get('iframe')).toBe('YES');
  expect(url.searchParams.get('lan')).toBe('1');
  expect(url.searchParams.get('turdet')).toBe('YES');
  expect(url.searchParams.get('links')).toBe('YES');
  expect(url.searchParams.has('art')).toBe(false);
  expect(isChessResultsUrl('https://s1.chess-results.com/tnr1445162.aspx?art=2&rd=3')).toBe(true);
  expect(isChessResultsUrl('intent://chess-results.com')).toBe(false);
});
