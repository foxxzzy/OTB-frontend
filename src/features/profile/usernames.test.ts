import { joinDisplayName, normaliseUsername, prepareIdentity, splitDisplayName, toSearchTerm, validateUsername } from './usernames';

describe('usernames', () => {
  it('normalises', () => {
    expect(normaliseUsername('  @Jane_Smith ')).toBe('jane_smith');
  });

  it('validates', () => {
    expect(validateUsername('gfod')).toBeNull();
    expect(validateUsername('j.smith_99')).toBeNull();
    expect(validateUsername('')).toBe('Choose a username.');
    expect(validateUsername('ab')).toContain('3–20 characters');
    expect(validateUsername('_jane')).toContain('starting with a letter or number');
    expect(validateUsername('jane smith')).not.toBeNull();
    expect(validateUsername('a'.repeat(21))).not.toBeNull();
  });
});

describe('display names', () => {
  it('requires both parts and joins them', () => {
    expect(joinDisplayName({ firstName: ' Jane ', lastName: 'van  der Berg' })).toEqual({ ok: true, displayName: 'Jane van der Berg' });
    expect(joinDisplayName({ firstName: '', lastName: 'Smith' })).toEqual({ ok: false, message: 'Enter your first name.' });
    expect(joinDisplayName({ firstName: 'Jane', lastName: ' ' })).toEqual({ ok: false, message: 'Enter your last name.' });
  });

  it('splits for editing', () => {
    expect(splitDisplayName('Jane van der Berg')).toEqual({ firstName: 'Jane', lastName: 'van der Berg' });
    expect(splitDisplayName(null)).toEqual({ firstName: '', lastName: '' });
  });
});

describe('toSearchTerm', () => {
  it('keeps letters, numbers and name punctuation only', () => {
    expect(toSearchTerm('@gfod')).toBe('gfod');
    expect(toSearchTerm("O'Brien, (x)*")).toBe("O'Brien x");
  });
});

describe('prepareIdentity', () => {
  it('normalises the username and joins the name', () => {
    expect(prepareIdentity({ username: ' @GFod ', firstName: ' George ', lastName: 'Fodor' })).toEqual({
      ok: true,
      username: 'gfod',
      displayName: 'George Fodor',
    });
  });

  it('requires every field', () => {
    expect(prepareIdentity({ username: '', firstName: 'A', lastName: 'B' })).toEqual({ ok: false, message: 'Choose a username.' });
    expect(prepareIdentity({ username: 'abc', firstName: '', lastName: 'B' })).toEqual({ ok: false, message: 'Enter your first name.' });
    expect(prepareIdentity({ username: 'abc', firstName: 'A', lastName: ' ' })).toEqual({ ok: false, message: 'Enter your last name.' });
  });
});
