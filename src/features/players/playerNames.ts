/** "Daniel Kovács" → "DK"; "alex@example.com" → "A". Null for an empty name. */
export function getInitials(name: string): string | null {
  const words = name.replace(/@.*$/, '').split(/[\s.\-_]+/).filter(Boolean);
  if (words.length === 0) return null;
  const letters = words.length === 1 ? words[0][0] : words[0][0] + words[words.length - 1][0];
  return letters.toUpperCase();
}

/** "Daniel Kovács" → "Daniel"; used for "Prepare for Daniel". */
export function getFirstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}
