/** pluralize(1, 'game') → "1 game"; pluralize(3, 'game') → "3 games" */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
