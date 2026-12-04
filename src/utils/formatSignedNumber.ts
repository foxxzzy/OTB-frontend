const MINUS = '−';

/** Formats signed values with a typographic minus: +8, −7, +1.2, −0.6. */
export function formatSignedNumber(value: number, fractionDigits = 0): string {
  const magnitude = Math.abs(value).toFixed(fractionDigits);
  if (value > 0) return `+${magnitude}`;
  if (value < 0) return `${MINUS}${magnitude}`;
  return fractionDigits > 0 ? magnitude : '0';
}
