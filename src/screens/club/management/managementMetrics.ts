import type { ClubOverview } from '@/features/club/clubApiTypes';
import type { FixtureList } from '@/features/club/fixtureTypes';
import { addCalendarMonths, isEcfMembershipStale, isMembershipDate, ukCalendarDate } from '@/features/ecf/membership';
import {isFixturePast,isFixtureUpcomingOrLive} from '@/features/club/fixtureWorkflow';

/** Cached ECF dates are evidence of expiry, not proof of identity ownership. */
export function expiringWithinThreeMonths(members: ClubOverview['members'], today = ukCalendarDate()) {
  const cutoff = addCalendarMonths(today, 3);
  return members.filter(m => m.status === 'approved' && isMembershipDate(m.membership?.dueDate)
    && m.membership.dueDate >= today && m.membership.dueDate < cutoff)
    .sort((a,b) => a.membership!.dueDate!.localeCompare(b.membership!.dueDate!));
}

export function managementMetrics(overview: ClubOverview, list: FixtureList, now = Date.now()) {
  const upcoming = list.fixtures.filter(f => f.workflow_stage!=='draft' && isFixtureUpcomingOrLive(f,now) && f.canManage)
    .sort((a,b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!));
  const pending = upcoming.filter(f => (f.teamSummary?.awaiting ?? 0) > 0);
  const members = overview.members.filter(m => m.status === 'approved');
  const today = ukCalendarDate(now);
  return {
    upcoming, pending,
    incomplete:upcoming.filter(f=>f.readiness?.state!=='complete'),
    drafts:list.fixtures.filter(f=>f.canManage && f.workflow_stage==='draft' && f.status!=='cancelled' && !isFixturePast(f,now)),
    pendingPlayers: upcoming.every(f => !!f.teamSummary) ? pending.reduce((sum,f) => sum + f.teamSummary!.awaiting, 0) : null,
    members,
    expiring: expiringWithinThreeMonths(members, today),
    unknownExpiry: members.filter(m => !isMembershipDate(m.membership?.dueDate)).length,
    staleExpiry:members.filter(m=>isEcfMembershipStale(m.membership?.checkedAt,now)).length,
    expired: members.filter(m => isMembershipDate(m.membership?.dueDate) && m.membership.dueDate < today),
  };
}
