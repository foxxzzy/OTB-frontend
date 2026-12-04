import {nameModerationError,validateDisplayName} from '@/features/moderation/nameValidation';
// Usernames and names: how people are identified and shown in the app.
//
// - username: unique, how other players find you (shown as "@username").
//   Stored lower-case so uniqueness can't be dodged with capitals.
// - display_name: your first and last name, both required, stored as one
//   string ("Jane Smith").

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_.]*$/;

export const USERNAME_RULES = `${USERNAME_MIN}–${USERNAME_MAX} characters: letters, numbers, _ and .`;

/** "@Jane_Smith " → "jane_smith". */
export function normaliseUsername(input: string): string {
  return input.trim().replace(/^@+/, '').toLowerCase();
}

/** A message when `username` (already normalised) can't be used, otherwise null. */
export function validateUsername(username: string): string | null {
  if (!username) return 'Choose a username.';
  if (username.length < USERNAME_MIN || username.length > USERNAME_MAX || !USERNAME_PATTERN.test(username)) {
    return `Usernames are ${USERNAME_RULES}, starting with a letter or number.`;
  }
  return nameModerationError(username,'username');
}

export const formatUsername = (username: string) => `@${username}`;

const tidy = (text: string) => text.trim().replace(/\s+/g, ' ');

export interface NameParts {
  firstName: string;
  lastName: string;
}

/** Validates both parts and joins them into the stored display name. */
export function joinDisplayName({ firstName, lastName }: NameParts): { ok: true; displayName: string } | { ok: false; message: string } {
  const first = tidy(firstName);
  const last = tidy(lastName);
  if (!first) return { ok: false, message: 'Enter your first name.' };
  if (!last) return { ok: false, message: 'Enter your last name.' };
  const displayName = `${first} ${last}`;
  const problem = validateDisplayName(displayName);
  if (problem) return {ok:false,message:problem};
  return { ok: true, displayName };
}

/** Splits a stored display name for editing: first word, then the rest. */
export function splitDisplayName(displayName: string | null): NameParts {
  const [firstName = '', ...rest] = tidy(displayName ?? '').split(' ');
  return { firstName, lastName: rest.join(' ') };
}

/** Characters PostgREST filters treat specially; stripped from search text. */
export function toSearchTerm(query: string): string {
  return query.replace(/^@+/, '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim();
}

/** Validates the username and name fields together, before saving. */
export function prepareIdentity(values: NameParts & { username: string }):
  | { ok: true; username: string; displayName: string }
  | { ok: false; message: string } {
  const username = normaliseUsername(values.username);
  const problem = validateUsername(username);
  if (problem) return { ok: false, message: problem };
  const name = joinDisplayName(values);
  if (!name.ok) return name;
  return { ok: true, username, displayName: name.displayName };
}
