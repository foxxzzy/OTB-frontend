import { formatUkDateTime as clubDateInput } from '@/utils/ukDateTime';
import {isUpcomingOrLive} from '@/utils/activityTime';

export { formatUkDateTime as clubDateInput, parseUkDateTime as parseClubDate } from '@/utils/ukDateTime';

export function isUpcomingClubEvent(event: { starts_at: string; ends_at: string | null; club_status: string; occurrence_skipped?:boolean; series_suspended?:boolean; all_day?:boolean; timezone?:string }, now = new Date()): boolean {
  if (event.club_status === 'cancelled' || event.occurrence_skipped || event.series_suspended) return false;
  return isUpcomingOrLive({startsAt:event.starts_at,endsAt:event.ends_at,allDay:event.all_day,timezone:event.timezone},now.getTime());
}
