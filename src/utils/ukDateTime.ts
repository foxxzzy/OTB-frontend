export function formatUkDateTime(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso));
  const value = (name: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === name)?.value;
  return `${value('year')}-${value('month')}-${value('day')} ${value('hour')}:${value('minute')}`;
}

export function parseUkDateTime(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) throw new Error('Use YYYY-MM-DD HH:mm for UK dates and times.');
  const localAsUtc = Date.parse(`${value.replace(' ', 'T')}:00Z`);
  if (!Number.isFinite(localAsUtc)) throw new Error('Enter a valid date and time.');
  const offsetAt = (instant: number) => {
    // Derive the offset from numeric UK date parts: native Intl may format
    // shortOffset as GMT+1 or GMT+01:00, which cannot both be parsed as Number.
    const local = formatUkDateTime(new Date(instant).toISOString());
    return Date.parse(`${local.replace(' ', 'T')}:00Z`) - Math.floor(instant / 60_000) * 60_000;
  };
  const instant = localAsUtc - offsetAt(localAsUtc - offsetAt(localAsUtc));
  const iso = new Date(instant).toISOString();
  if (formatUkDateTime(iso) !== value) throw new Error('This UK date/time does not exist. Check the date or daylight-saving change.');
  return iso;
}
