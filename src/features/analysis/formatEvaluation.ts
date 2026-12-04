import { formatSignedNumber } from '@/utils/formatSignedNumber';

/** Engine evaluation in pawns: "+1.2", "−0.6", "+0.55" (one decimal unless two are needed). */
export function formatEvaluation(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const needsTwoDigits = Math.round(rounded * 100) % 10 !== 0;
  return formatSignedNumber(rounded, needsTwoDigits ? 2 : 1);
}
