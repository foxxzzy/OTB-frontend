import {AccountReportAction} from '@/features/moderation/AccountReportAction';
import {View} from 'react-native';
import {Text} from '@/components/ui/Text';
import type {FixtureAssignment, LeagueFixture} from '@/features/club/fixtureTypes';
import {fixtureAssignmentLabel} from '@/features/club/fixtureWorkflow';
import {useTheme} from '@/styles';
import {FixtureReply} from './FixtureCard';

/** Selection is derived only from assignments/invitations, never availability. */
export function fixtureSelectionMessage(fixture: LeagueFixture, assignments: readonly FixtureAssignment[]) {
 const own = fixture.selection;
 if (own) {
  if (own.confirmation_requested_at !== null && own.response === 'declined') return {title: 'Selection declined', detail: 'Your captain knows you will not take this place.'};
  if (own.confirmation_requested_at !== null && own.response === 'confirmed') return {title: 'Your place is confirmed.', detail: "You're in the lineup for this fixture."};
  return {title: 'Selected for the team.', detail: own.confirmation_requested_at ? 'Review your board assignment and confirm your place below.' : 'The captain is arranging the lineup. Confirmation has not been requested yet.'};
 }
 if (fixture.invitation?.selection_status === 'not_selected') return {title: 'Not selected.', detail: 'The captain has marked you as not selected for this request.'};
 if (fixture.readiness?.state === 'complete' && fixture.workflow_stage !== 'draft') return {title: 'No board assigned to you.', detail: 'The team has a confirmed lineup. Contact your captain if you expected to play.'};
 if (!assignments.length) return {title: "The captain hasn't selected the team yet.", detail: 'Your availability response does not reserve a place in the team.'};
 return {title: 'The captain is arranging the team.', detail: 'You do not have a board assignment in the current lineup.'};
}

export function FixtureTeamLineup({fixture, assignments, managing, onChanged}: {fixture: LeagueFixture; assignments: readonly FixtureAssignment[]; managing: boolean; onChanged: () => void|Promise<void>}) {
 const {colors} = useTheme(), message = fixtureSelectionMessage(fixture, assignments);
 const rows = [...assignments].sort((a, b) => (a.board ?? Infinity) - (b.board ?? Infinity));
 const confirmed = fixture.readiness?.state === 'complete' && fixture.workflow_stage !== 'draft';
 const awaiting = rows.some(a => a.confirmation_requested_at !== null && a.response === 'awaiting');
 const provisional = rows.length > 0 && !confirmed && !awaiting && rows.every(a => a.profile_id !== null && a.confirmation_requested_at === null);
 return <View style={{gap: 14}}>
  <View style={{gap: 5}}><Text variant="bodyStrong">{message.title}</Text><Text tone="secondary">{message.detail}</Text>
   {fixture.selection?.board != null && <Text variant="caption" tone="copper">Your board: {fixture.selection.board}{fixture.selection.colour ? ` · ${fixture.selection.colour === 'white' ? 'White' : 'Black'}` : ''}</Text>}
  </View>
  <FixtureReply fixture={fixture} onChanged={onChanged} showIntroduction={false}/>
  {confirmed && <Text variant="caption" tone="win">Lineup confirmed</Text>}
  {!confirmed && awaiting && <Text variant="caption" tone="muted">Awaiting player confirmations</Text>}
  {provisional && <Text variant="caption" tone="muted">Provisional lineup · confirmation has not been requested</Text>}
  {!rows.length && <Text variant="caption" tone="muted">Board assignments will appear here.</Text>}
  {rows.map((assignment, index) => <View key={assignment.id ?? assignment.profile_id ?? index} style={{flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderColor: colors.hairlineFaint}}>
   <View style={{minWidth: 38, alignItems: 'center', gap: 2}}><Text variant="micro" tone="muted">Board</Text><Text variant="bodyStrong">{assignment.board ?? '—'}</Text></View>
   <View style={{flex: 1, minWidth: 0, gap: 3}}>
    <Text variant="bodyStrong">{assignment.name}</Text>
    <Text variant="caption" tone="secondary">{[assignment.colour === 'white' ? 'White' : assignment.colour === 'black' ? 'Black' : null, assignment.profile_id === null && !managing ? assignment.response === 'confirmed' ? 'Confirmed' : 'Awaiting confirmation' : assignment.mayWithdraw ? 'Confirmed · May withdraw' : assignment.conditional && assignment.response === 'awaiting' ? 'Awaiting player decision' : fixtureAssignmentLabel(assignment)].filter(Boolean).join(' · ')}</Text>
   </View>
   {assignment.profile_id&&<AccountReportAction accountId={assignment.profile_id} clubId={fixture.club_id}/>}
  </View>)}
 </View>;
}
