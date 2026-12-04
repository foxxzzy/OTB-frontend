import { browserDateValue, constrainPickerDate, dateFieldBounds, dateFieldLabel, parseBrowserDate, pickerDate, pickerValue } from './dateFieldValue';

test('calendar dates round-trip without a device timezone shift', () => {
  const date = pickerDate('2026-10-30', 'date');
  expect(date.toISOString()).toBe('2026-10-30T12:00:00.000Z');
  expect(pickerValue(date, 'date')).toBe('2026-10-30');
  expect(browserDateValue('2026-10-30', 'date')).toBe('2026-10-30');
  expect(dateFieldLabel('2026-10-30', 'date')).toBe('30 Oct 2026');
});

test('event picker values retain their instant and display UK time across BST', () => {
  expect(browserDateValue('2026-07-10T18:30:00Z', 'datetime')).toBe('2026-07-10T19:30');
  expect(parseBrowserDate('2026-07-10T19:30', 'datetime')).toBe('2026-07-10T18:30:00.000Z');
  expect(parseBrowserDate('2026-11-10T19:30', 'datetime')).toBe('2026-11-10T19:30:00.000Z');
  expect(dateFieldLabel('2026-07-10T18:30:00Z', 'datetime')).toBe('10 Jul 2026 · 19:30 UK');
  expect(pickerValue(new Date('2026-07-10T18:30:45.123Z'), 'datetime')).toBe('2026-07-10T18:30:00.000Z');
});

test('empty optional dates stay empty and nonexistent UK times are rejected', () => {
  expect(parseBrowserDate('', 'datetime')).toBe('');
  expect(browserDateValue('', 'datetime')).toBe('');
  expect(dateFieldLabel('', 'datetime')).toBe('Choose date and time');
  expect(() => parseBrowserDate('2026-03-29T01:30', 'datetime')).toThrow('does not exist');
  expect(() => parseBrowserDate('2026-02-30T19:30', 'datetime')).toThrow();
});

 test('invalid cached dates do not crash picker initialization or labels',()=>{
 expect(Number.isFinite(pickerDate('invalid','datetime').getTime())).toBe(true);
 expect(dateFieldLabel('invalid','datetime')).toBe('Choose date and time');
 expect(browserDateValue('invalid','datetime')).toBe('');
 });
test('scheduling defaults use the UK calendar day and the next selectable minute',()=>{
 const now=Date.parse('2026-07-10T23:30:15Z');
 expect(dateFieldBounds('date',undefined,undefined,false,now).minimum).toBe('2026-07-11');
 expect(dateFieldBounds('datetime',undefined,undefined,false,now).minimum).toBe('2026-07-10T23:31:00.000Z');
 expect(dateFieldBounds('datetime','2020-01-01T00:00Z',undefined,false,now).minimum).toBe('2026-07-10T23:31:00.000Z');
 expect(dateFieldBounds('datetime','2030-01-01T00:00:30Z',undefined,false,now).minimum).toBe('2030-01-01T00:01:00.000Z');
});
test('game history opts out of the floor while min/max still bound any selected value',()=>{
 const now=Date.parse('2026-11-07T12:00Z');
 expect(dateFieldBounds('date',undefined,'2026-11-07',true,now).minimum).toBeUndefined();
 expect(constrainPickerDate(new Date('2020-01-01T12:00Z'),'date',undefined,'2026-11-07',true,now)?.toISOString()).toBe('2020-01-01T12:00:00.000Z');
 expect(constrainPickerDate(new Date('2030-01-01T12:00Z'),'date',undefined,'2026-11-07',true,now)?.toISOString()).toBe('2026-11-07T12:00:00.000Z');
 expect(dateFieldBounds('datetime',undefined,'2020-01-01T12:00Z',false,now).empty).toBe(true);
 expect(constrainPickerDate(new Date(now),'datetime',undefined,'2020-01-01T12:00Z',false,now)).toBeNull();
});
