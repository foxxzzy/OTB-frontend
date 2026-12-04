/** Only official Chess-Results hosts, including its numbered tournament servers. */
export function isChessResultsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && /^(?:(?:www|s\d+)\.)?chess-results\.com$/i.test(url.hostname)
      && !url.username && !url.password && !url.port;
  } catch { return false; }
}

/** Store a tournament link, without user-supplied view parameters or fragments. */
export function normalizeChessResultsUrl(value: string): string | null {
  if (!value.trim()) return null;
  let url: URL;
  try { url = new URL(value.trim()); } catch { throw new Error('Paste a Chess-Results tournament link, such as https://chess-results.com/tnr123456.aspx.'); }
  if (url.protocol === 'http:') url.protocol = 'https:';
  if (!isChessResultsUrl(url.href) || !/^\/tnr[1-9]\d*\.aspx$/i.test(url.pathname)) {
    throw new Error('Use an official Chess-Results tournament link ending in tnr followed by its number and .aspx.');
  }
  const node = url.searchParams.get('SNode');
  url.search = '';
  url.hash = '';
  if (node && /^S\d+$/i.test(node)) url.searchParams.set('SNode', node.toUpperCase());
  return url.toString();
}

/** Published by Chess-Results: https://chess-results.com/FAQ.aspx?id=5320&lan=1 */
export function chessResultsEmbedUrl(value: string): string {
  const normalized = normalizeChessResultsUrl(value);
  if (!normalized) throw new Error('No Chess-Results tournament is linked.');
  const url = new URL(normalized);
  url.searchParams.set('lan', '1');
  url.searchParams.set('iframe', 'YES');
  url.searchParams.set('turdet', 'YES');
  url.searchParams.set('links', 'YES');
  url.searchParams.set('css', '1');
  return url.toString();
}
