import {calendarDay,isUpcomingOrLive} from './activityTime';
const now=Date.parse('2026-07-10T20:00:00Z');
test('end times keep live and overnight activities visible and expire at the exact end',()=>{
 const activity={startsAt:'2026-07-10T19:00:00+01:00',endsAt:'2026-07-11T01:00:00+01:00'};
 expect(isUpcomingOrLive(activity,now)).toBe(true);
 expect(isUpcomingOrLive(activity,Date.parse(activity.endsAt))).toBe(false);
 expect(isUpcomingOrLive({...activity,endsAt:'2026-07-10T19:00:00Z'},now)).toBe(false);
 expect(isUpcomingOrLive({...activity,startsAt:'invalid'},now)).toBe(false);
});
test('legacy unknown end times never keep timed activities live indefinitely',()=>{
 expect(isUpcomingOrLive({startsAt:'2026-07-10T19:00:00Z'},now)).toBe(false);
 expect(isUpcomingOrLive({startsAt:'2026-07-10T21:00:00Z'},now)).toBe(true);
});
test('all-day records without an end expire at midnight in their own timezone, including DST',()=>{
 const day={startsAt:'2026-07-09T23:00:00Z',allDay:true,timezone:'Europe/London'};
 expect(isUpcomingOrLive(day,Date.parse('2026-07-10T22:59:59Z'))).toBe(true);
 expect(isUpcomingOrLive(day,Date.parse('2026-07-10T23:00:00Z'))).toBe(false);
 expect(calendarDay(Date.parse('2026-03-29T23:30:00Z'))).toBe('2026-03-30');
 expect(calendarDay(Date.parse('2026-10-25T23:30:00Z'))).toBe('2026-10-25');
});
