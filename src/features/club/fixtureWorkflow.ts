import type { TableRow } from '../../lib/supabase/database.types.js';
import type { FixtureAssignment, LeagueFixture } from './fixtureTypes.js';
import {calendarDay} from '../../utils/activityTime.ts';

/** Fixtures store the chosen end as a duration, rather than a separate column. */
export function isFixturePast(f:Pick<LeagueFixture,'status'|'starts_at'> & Partial<Pick<LeagueFixture,'duration_minutes'|'fixture_date'|'timezone'>>,now=Date.now()):boolean {
  if(f.status==='completed')return true;
  if(f.starts_at){
    const start=Date.parse(f.starts_at);
    const duration=f.duration_minutes ?? 240;
    return !Number.isFinite(start) || start+Math.max(0,duration)*60_000<=now;
  }
  return !!f.fixture_date && f.fixture_date<calendarDay(now,f.timezone);
}
export function isFixtureUpcomingOrLive(f:LeagueFixture,now=Date.now()) {
  return f.status==='scheduled' && !isFixturePast(f,now);
}

export function fixtureAssignmentLabel(a:FixtureAssignment) {
  if(a.profile_id===null)return a.response==='confirmed' && a.captain_confirmed_at?'Confirmed by captain':'Captain needs to confirm';
  return a.response==='declined'?'Player declined':a.confirmation_requested_at===null?'Ready to request confirmation':a.response==='confirmed'?'Confirmed':'Waiting for confirmation';
}

export type FixtureReadiness = {
  state: 'complete' | 'incomplete' | 'cancelled' | 'completed' | 'postponed';
  requiredBoards: number | null;
  confirmedBoards: number;
  missingBoards: number[];
  reasons: string[];
  declinedBoards?: number[];
  unrequestedBoards?: number[];
  manualUnconfirmedBoards?: number[];
  unavailableBoards?: number[];
};

/** The BFF and tests use this one definition. UI renders the returned representation. */
export function calculateFixtureReadiness(
  fixture: Pick<TableRow<'club_fixtures'>, 'status' | 'expected_boards'>,
  assignments: ReadonlyArray<Pick<TableRow<'fixture_assignments'>, 'board' | 'response' | 'confirmation_requested_at'> & Partial<Pick<TableRow<'fixture_assignments'>,'profile_id'|'manual_name'|'captain_confirmed_at'>>>,
  unavailableSelections=0,
  unavailableBoards:number[]=[],
): FixtureReadiness {
  const requiredBoards = fixture.expected_boards;
  const boards = requiredBoards ? Array.from({length:requiredBoards}, (_,i)=>i+1) : [];
  const missingBoards = boards.filter(board=>!assignments.some(a=>a.board===board));
  const isManual=(a:typeof assignments[number])=>a.profile_id===null && !!a.manual_name;
  const confirmedBoards = boards.filter(board=>assignments.some(a=>a.board===board && a.response==='confirmed' && (isManual(a)?!!a.captain_confirmed_at:a.confirmation_requested_at!==null))).length;
  const state = fixture.status==='cancelled' || fixture.status==='completed' || fixture.status==='postponed' ? fixture.status : null;
  const reasons:string[]=[];
  if(unavailableSelections)reasons.push(`${unavailableSelections} selected player${unavailableSelections===1?' is':'s are'} unavailable.`);
  if (!requiredBoards) reasons.push('Set the number of boards.');
  if (missingBoards.length) reasons.push(`${missingBoards.length} board${missingBoards.length===1?' needs':'s need'} a player.`);
  const unplaced = assignments.filter(a=>a.board===null || !!requiredBoards && a.board>requiredBoards).length;
  const declined = assignments.filter(a=>a.response==='declined').length;
  const awaiting = assignments.filter(a=>a.response==='awaiting' || a.response==='confirmed' && (isManual(a)?!a.captain_confirmed_at:a.confirmation_requested_at===null)).length;
  if (unplaced) reasons.push(`${unplaced} player${unplaced===1?' needs':'s need'} a valid board.`);
  if (declined) reasons.push(`${declined} player${declined===1?' has':'s have'} declined. Choose ${declined===1?'a replacement':'replacements'}.`);
  if (awaiting) reasons.push(`${awaiting} player${awaiting===1?' hasn’t':'s haven’t'} confirmed.`);
  const complete = !!requiredBoards && confirmedBoards===requiredBoards && assignments.length===requiredBoards && !missingBoards.length && !unplaced && !declined && !awaiting && !unavailableSelections;
  const boardNumbers=(rows:typeof assignments)=>rows.flatMap(a=>a.board===null?[]:[a.board]);
  return {state:state ?? (complete?'complete':'incomplete'),requiredBoards,confirmedBoards,missingBoards,reasons:state?[]:complete?[`All ${requiredBoards} boards confirmed.`]:reasons,
    unavailableBoards,declinedBoards:boardNumbers(assignments.filter(a=>a.response==='declined')),
    unrequestedBoards:boardNumbers(assignments.filter(a=>!isManual(a) && a.response==='awaiting' && a.confirmation_requested_at===null)),
    manualUnconfirmedBoards:boardNumbers(assignments.filter(a=>isManual(a) && (a.response!=='confirmed' || !a.captain_confirmed_at)))};
}

export type CaptainFixtureStatus={tone:'action'|'waiting'|'ready'|'muted';label:string;reason:string;action:string;section:'overview'|'availability'|'lineup'|'confirmations'|'edit';board?:number};
/** Next action is derived from the same persisted lineup/replies as readiness. */
export function captainFixtureStatus(f:LeagueFixture,now=Date.now()):CaptainFixtureStatus {
  const result=(tone:CaptainFixtureStatus['tone'],label:string,reason:string,action:string,section:CaptainFixtureStatus['section'],board?:number)=>({tone,label,reason,action,section,...(board?{board}:{})});
  if(['cancelled','completed','postponed'].includes(f.status))return result('muted',f.status==='cancelled'?'Cancelled':f.status==='completed'?'Completed':'Postponed',f.status==='postponed'?'Update the match details when a new date is agreed.':'','View fixture','overview');
  if(isFixturePast(f,now))return result('muted','Previous fixture','','View fixture','overview');
  if(f.starts_at && Date.parse(f.starts_at)<=now)return result('muted','In progress','','View lineup','lineup');
  if(f.readiness?.state==='complete')return result('ready','Ready',`All ${f.expected_boards} boards confirmed.`,'View lineup','lineup');
  const r=f.readiness;
  if(!f.expected_boards)return result('action','Needs attention','Set the number of boards.','Edit fixture','edit');
  const declined=r?.declinedBoards?.[0] ?? r?.unavailableBoards?.[0];
  const empty=r?.missingBoards[0];
  const board=declined ?? empty;
  if(r?.manualUnconfirmedBoards?.length)return result('action','Needs attention',`Check the player on Board ${r.manualUnconfirmedBoards[0]}.`,'Confirm player','lineup',r.manualUnconfirmedBoards[0]);
  if(board && (f.availableCount ?? 0)>0)return result('action','Needs attention',declined?`Board ${board} needs a replacement.`:`Board ${board} needs a player.`,declined?'Find replacement':'Complete lineup','lineup',board);
  if(board && f.availabilitySummary?.replacementBoardsWaiting?.includes(board))return result('waiting','Waiting for players',`Looking for a replacement for Board ${board}.`,'Review responses','availability',board);
  if(declined)return result('action','Needs attention',`Board ${declined} needs a replacement.`,'Find replacement','lineup',declined);
  if(r?.unrequestedBoards?.length)return result('action','Needs attention',`${r.unrequestedBoards.length} player${r.unrequestedBoards.length===1?' is':'s are'} ready to be asked.`,'Request confirmations','confirmations');
  if(!board && (f.teamSummary?.awaiting ?? 0)>0)return result('waiting','Waiting for confirmations',`${f.teamSummary!.awaiting} player${f.teamSummary!.awaiting===1?' hasn’t':'s haven’t'} replied.`,'Review confirmations','confirmations');
  if(f.workflow_stage==='draft' || !(f.availabilitySummary?.invited ?? 0))return result('action','Needs attention','Ask players if they can play.','Request availability','availability');
  if((f.availabilitySummary?.awaiting ?? 0)>0)return result('waiting','Waiting for players',`${f.availabilitySummary!.awaiting} player${f.availabilitySummary!.awaiting===1?' hasn’t':'s haven’t'} replied.`,'Review responses','availability');
  return result('action','Needs attention',board?`Board ${board} needs a player.`:'Review your lineup.','Ask more players','availability',board);
}

export type PersonalFixtureState = 'none'|'draft'|'cancelled'|'postponed'|'past'|'availability_requested'|'available'|'conditional'|'unavailable'|'not_selected'|'provisional'|'confirmation_requested'|'confirmed'|'declined';
/** Mirrors the SQL reply gate. Confirmation stage may contain new replacement invitations. */
export function canReplyToFixtureAvailability(f:LeagueFixture,now=Date.now()):boolean {
  if(!isActiveUpcomingFixture(f,now) || f.workflow_stage==='draft' || f.invitation?.selection_status==='not_selected')return false;
  if(f.selection && f.selection.confirmation_requested_at!==null)return false;
  return !!f.invitation || (!f.workflow_stage || f.workflow_stage==='legacy') && f.selection_mode==='open';
}
export function personalFixtureState(f: LeagueFixture, now=Date.now()): PersonalFixtureState {
  if(f.status==='cancelled')return 'cancelled';
  if(f.status==='postponed')return 'postponed';
  if(f.workflow_stage==='draft')return 'draft';
  if(f.status!=='scheduled' || !f.starts_at || isFixturePast(f,now))return 'past';
  if(Date.parse(f.starts_at)<=now && f.selection?.response!=='confirmed')return 'past';
  if(f.selection){
    if(f.selection.confirmation_requested_at===null){
      if(f.invitation?.selection_status==='not_selected')return 'not_selected';
      if(f.availability?.response==='unavailable')return 'unavailable';
      return !f.availability && canReplyToFixtureAvailability(f,now)?'availability_requested':'provisional';
    }
    if(f.selection.response==='declined')return 'declined';
    return f.selection.response==='confirmed'?'confirmed':'confirmation_requested';
  }
  if(f.invitation?.selection_status==='not_selected')return 'not_selected';
  if(f.availability?.response==='unavailable')return 'unavailable';
  const invited=!!f.invitation || (!f.workflow_stage || f.workflow_stage==='legacy') && f.selection_mode==='open';
  if(!invited)return 'none';
  return f.availability?.response ?? 'availability_requested';
}
export const personalFixtureLabels:Record<PersonalFixtureState,string>={
  none:'Club fixture',draft:'Draft',cancelled:'Cancelled',postponed:'Postponed',past:'Previous fixture',availability_requested:'Are you available?',
  conditional:'Would switch · awaiting team selection',available:'Available · awaiting team selection',unavailable:'Unavailable',not_selected:'Not selected',provisional:'Selected · awaiting captain',
  confirmation_requested:'Selected · please confirm',confirmed:'Selected · confirmed',declined:'Selection declined',
};
export function isPersonalFixtureUpcoming(f:LeagueFixture,now=Date.now()) {
  if(!isActiveUpcomingFixture(f,now))return f.workflow_stage!=='draft' && isFixtureUpcomingOrLive(f,now) && f.selection?.response==='confirmed';
  return ['availability_requested','available','conditional','provisional','confirmation_requested','confirmed'].includes(personalFixtureState(f,now));
}
export function isActiveUpcomingFixture(f:Pick<LeagueFixture,'status'|'starts_at'>,now=Date.now()) {
  return f.status==='scheduled' && !!f.starts_at && Date.parse(f.starts_at)>now;
}
export function invitationRecipients(mode:'team'|'everyone'|'players',teamIds:readonly string[],clubIds:readonly string[],extraIds:readonly string[]) {
  const eligible=new Set(clubIds);
  return [...new Set([...(mode==='team'?teamIds:mode==='everyone'?clubIds:[]),...extraIds])].filter(id=>eligible.has(id));
}
export function nextFixtureAction(f:LeagueFixture):{label:string;section:'overview'|'availability'|'lineup'|'edit'} {
  const status=f.captainStatus ?? captainFixtureStatus(f);
  return {label:status.action,section:status.section==='confirmations'?'lineup':status.section};
}
