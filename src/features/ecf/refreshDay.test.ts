import {usedManualRefreshToday,ukCalendarDay} from './refreshDay';
test('same UK day is blocked, following midnight allowed',()=>{
 expect(usedManualRefreshToday('2026-11-02T09:00:00Z',new Date('2026-11-02T17:00:00Z'))).toBe(true);
 expect(usedManualRefreshToday('2026-11-02T23:50:00Z',new Date('2026-11-03T00:10:00Z'))).toBe(false);
});
test('BST midnight is 23:00 UTC and repeated autumn hour stays on one UK day',()=>{
 expect(usedManualRefreshToday('2026-06-01T22:50:00Z',new Date('2026-06-01T23:10:00Z'))).toBe(false);
 expect(usedManualRefreshToday('2026-10-25T00:30:00Z',new Date('2026-10-25T01:30:00Z'))).toBe(true);
 expect(ukCalendarDay(new Date('2026-03-29T23:30:00Z'))).toBe('30/03/2026');
 expect(usedManualRefreshToday(null)).toBe(false);
});
