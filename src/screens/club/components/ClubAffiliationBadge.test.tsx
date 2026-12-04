import { Children, isValidElement, type ReactNode } from 'react';
import { ClubAffiliationBadge } from './ClubAffiliationBadge';
import type { ClubAffiliation } from '@/features/club/clubApiTypes';

jest.mock('@/styles', () => ({ useTheme: () => ({ colors: { win: 'green', loss: 'red', muted: 'grey', onAccent: 'white' } }) }));
function texts(node: ReactNode): string[] {
  return Children.toArray(node).flatMap(child => typeof child === 'string' ? [child]
    : isValidElement<{ children?: ReactNode }>(child) ? texts(child.props.children) : []);
}
const affiliation: ClubAffiliation = { status: 'affiliated', clubs: [], checkedAt: null, needsRefresh: false };

test('matching and non-matching affiliations have explicit labels alongside their icons', () => {
  expect(texts(ClubAffiliationBadge({ affiliation, clubCode: '9BAJ' }))).toContain('ECF affiliated');
  expect(texts(ClubAffiliationBadge({ affiliation: { ...affiliation, status: 'not_affiliated' }, clubCode: '9BAJ' }))).toContain('Not listed with this club by ECF');
});

test('network failure and missing club codes are unknown, never a false negative affiliation', () => {
  const failed = texts(ClubAffiliationBadge({ affiliation, failed: true, clubCode: '9BAJ' }));
  expect(failed).toContain('ECF check unavailable');
  expect(failed).not.toContain('Not listed with this club by ECF');
  expect(texts(ClubAffiliationBadge({ affiliation: { ...affiliation, status: 'unknown' }, clubCode: null }))).toContain('Club ECF code not set');
});
