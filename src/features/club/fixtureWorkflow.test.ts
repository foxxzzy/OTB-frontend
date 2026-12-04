import {calculateFixtureReadiness,canReplyToFixtureAvailability,captainFixtureStatus,invitationRecipients,isPersonalFixtureUpcoming,personalFixtureState} from './fixtureWorkflow';
import type {LeagueFixture} from './fixtureTypes';
const request='2030-01-01T12:00:00Z';
const confirmed=(board:number)=>({board,response:'confirmed' as const,confirmation_requested_at:request});
const fixture={expected_boards:4,status:'scheduled' as const};
test('readiness is consistent across all 216 combinations of empty, registered and manual boards',()=>{
  const options=(board:number)=>[
    null,
    {...confirmed(board),profile_id:`player-${board}`},
    {...confirmed(board),profile_id:`player-${board}`,response:'awaiting' as const},
    {...confirmed(board),profile_id:`player-${board}`,response:'declined' as const},
    {...confirmed(board),profile_id:null,manual_name:`Guest ${board}`,captain_confirmed_at:request},
    {...confirmed(board),profile_id:null,manual_name:`Guest ${board}`,captain_confirmed_at:null},
  ];
  for(const a of options(1))for(const b of options(2))for(const c of options(3)){
    const rows=[a,b,c].filter((row):row is NonNullable<typeof row>=>row!==null);
    const explicit=[a,b,c].map(row=>!!row && row.response==='confirmed' && (row.profile_id!==null || !!row.captain_confirmed_at));
    const readiness=calculateFixtureReadiness({status:'scheduled',expected_boards:3},rows);
    expect(readiness.confirmedBoards).toBe(explicit.filter(Boolean).length);
    expect(readiness.state==='complete').toBe(explicit.every(Boolean));
    expect(calculateFixtureReadiness({status:'cancelled',expected_boards:3},rows).state).toBe('cancelled');
  }
});
test('readiness requires every real board and an explicit confirmation; withdrawal and replacement change readiness',()=>{
  expect(calculateFixtureReadiness(fixture,[])).toMatchObject({state:'incomplete',missingBoards:[1,2,3,4],confirmedBoards:0});
  const team=[1,2,3,4].map(confirmed);
  expect(calculateFixtureReadiness(fixture,team)).toMatchObject({state:'complete',confirmedBoards:4});
  expect(calculateFixtureReadiness(fixture,[...team.slice(0,3),{...confirmed(4),response:'declined'}])).toMatchObject({state:'incomplete',confirmedBoards:3});
  expect(calculateFixtureReadiness(fixture,[...team.slice(0,3),{...confirmed(4),response:'awaiting',confirmation_requested_at:null}]).state).toBe('incomplete');
  expect(calculateFixtureReadiness(fixture,team).state).toBe('complete');
});
test('unknown boards, provisional rows, extra players and cancelled fixtures can never appear Complete',()=>{
  const team=[1,2,3,4].map(confirmed);
  for(const rows of [[...team,{...confirmed(5),board:null}],[...team.slice(0,3),confirmed(5)],[...team.slice(0,3),{...confirmed(4),confirmation_requested_at:null}]])expect(calculateFixtureReadiness(fixture,rows).state).toBe('incomplete');
  expect(calculateFixtureReadiness({...fixture,expected_boards:null},team).state).toBe('incomplete');
  expect(calculateFixtureReadiness({...fixture,status:'cancelled'},team)).toMatchObject({state:'cancelled',reasons:[]});
  expect(calculateFixtureReadiness({status:'scheduled',expected_boards:2},[confirmed(1),confirmed(2)]).state).toBe('complete');
});
const game={status:'scheduled',starts_at:'2030-11-17T19:30:00Z',workflow_stage:'availability',invitation:{request_round:1,selection_status:'pending'},selection:null,availability:null} as LeagueFixture;
test('live fixtures have no organising action and become historical only after the end',()=>{
  expect(captainFixtureStatus({...game,expected_boards:4},Date.parse(game.starts_at!))).toMatchObject({tone:'muted',label:'In progress',section:'lineup'});
  expect(captainFixtureStatus({...game,duration_minutes:60},Date.parse(game.starts_at!)+3600000)).toMatchObject({tone:'muted',label:'Previous fixture',section:'overview'});
  const live={...game,duration_minutes:60,selection:{response:'confirmed',confirmation_requested_at:request} as LeagueFixture['selection']};
  expect(isPersonalFixtureUpcoming(live,Date.parse(game.starts_at!)+1000)).toBe(true);
  expect(canReplyToFixtureAvailability(live,Date.parse(game.starts_at!)+1000)).toBe(false);
  expect(isPersonalFixtureUpcoming(live,Date.parse(game.starts_at!)+3600000)).toBe(false);
});
test('personal visibility distinguishes invitations, provisional lineups, confirmations and Not selected',()=>{
  expect(personalFixtureState(game)).toBe('availability_requested');
  const available={...game,availability:{response:'available'} as LeagueFixture['availability']};
  expect(personalFixtureState(available)).toBe('available');
  const unselected={...available,invitation:{...game.invitation!,selection_status:'not_selected' as const}};
  expect(personalFixtureState(unselected)).toBe('not_selected');expect(isPersonalFixtureUpcoming(unselected)).toBe(false);
  const selected={...available,selection:{response:'awaiting',confirmation_requested_at:null} as NonNullable<LeagueFixture['selection']>};
  expect(personalFixtureState(selected)).toBe('provisional');
  expect(personalFixtureState({...selected,selection:{...selected.selection,confirmation_requested_at:request}})).toBe('confirmation_requested');
  expect(personalFixtureState({...selected,selection:{...selected.selection,confirmation_requested_at:request,response:'confirmed'}})).toBe('confirmed');
  for(const f of [{...selected,status:'cancelled' as const},{...selected,workflow_stage:'draft' as const},{...game,availability:{response:'unavailable'} as LeagueFixture['availability']},{...selected,selection:{...selected.selection,confirmation_requested_at:request,response:'declined' as const}}])expect(isPersonalFixtureUpcoming(f)).toBe(false);
  expect(personalFixtureState({...selected,availability:null})).toBe('availability_requested');
  expect(personalFixtureState({...selected,availability:{response:'unavailable'} as LeagueFixture['availability']})).toBe('unavailable');
});
test('all recipient modes include extras and deduplicate membership overlaps',()=>{
  const club=['1','2','3','4','5','6','7'];
  expect(invitationRecipients('team',club.slice(0,5),club,['2','6','7'])).toEqual(club);
  expect(invitationRecipients('everyone',[],club,['2','7'])).toEqual(club);
  expect(invitationRecipients('players',[],club,['6','6','7'])).toEqual(['6','7']);
});
test('captain-confirmed non-app boards count as ready without pretending to be self-confirmed accounts',()=>{
  const guest={board:2,profile_id:null,manual_name:'Guest',response:'confirmed' as const,confirmation_requested_at:null,captain_confirmed_at:request};
  const f={status:'scheduled' as const,expected_boards:2};
  expect(calculateFixtureReadiness(f,[confirmed(1),guest])).toMatchObject({state:'complete',confirmedBoards:2});
  expect(calculateFixtureReadiness(f,[confirmed(1),{...guest,captain_confirmed_at:null}])).toMatchObject({state:'incomplete',confirmedBoards:1,manualUnconfirmedBoards:[2]});
});
test('captain colours describe the next actor while underlying readiness remains incomplete',()=>{
  const f={...fixture,workflow_stage:'availability',availabilitySummary:{invited:5,awaiting:5,available:0,unavailable:0},availableCount:0,readiness:calculateFixtureReadiness(fixture,[])} as unknown as LeagueFixture;
  expect(captainFixtureStatus({...f,workflow_stage:'draft',availabilitySummary:undefined})).toMatchObject({tone:'action',action:'Request availability'});
  expect(captainFixtureStatus(f)).toMatchObject({tone:'waiting',label:'Waiting for players'});
  expect(captainFixtureStatus({...f,availableCount:2})).toMatchObject({tone:'action',action:'Complete lineup'});
  const selected=[1,2,3,4].map(board=>({...confirmed(board),response:'awaiting' as const,confirmation_requested_at:null}));
  expect(captainFixtureStatus({...f,readiness:calculateFixtureReadiness(fixture,selected)})).toMatchObject({tone:'action',action:'Request confirmations'});
  const waiting={...f,readiness:calculateFixtureReadiness(fixture,selected.map(a=>({...a,confirmation_requested_at:request}))),teamSummary:{selected:4,awaiting:4,confirmed:0,declined:0}};
  expect(captainFixtureStatus(waiting)).toMatchObject({tone:'waiting',label:'Waiting for confirmations'});
  expect(captainFixtureStatus({...waiting,readiness:calculateFixtureReadiness(fixture,[1,2,3,4].map(confirmed))})).toMatchObject({tone:'ready',label:'Ready'});
});
test('replacement status changes from captain action to waiting and back when someone is available',()=>{
  const rows=[...([1,2,3].map(confirmed)),{...confirmed(4),response:'declined' as const}];
  const f={...fixture,workflow_stage:'confirmation',readiness:calculateFixtureReadiness(fixture,rows),availableCount:0,availabilitySummary:{invited:7,awaiting:0,available:0,unavailable:0}} as unknown as LeagueFixture;
  expect(captainFixtureStatus(f)).toMatchObject({tone:'action',action:'Find replacement',board:4});
  const asked={...f,availabilitySummary:{...f.availabilitySummary!,replacementBoardsWaiting:[4]}};
  expect(captainFixtureStatus(asked)).toMatchObject({tone:'waiting',reason:'Looking for a replacement for Board 4.'});
  expect(captainFixtureStatus({...asked,availableCount:1})).toMatchObject({tone:'action',action:'Find replacement'});
});
test('a player changing availability after selection needs replacing, not a final confirmation request',()=>{
  const rows=[1,2,3,4].map(board=>({...confirmed(board),response:'awaiting' as const,confirmation_requested_at:null}));
  const f={...fixture,readiness:calculateFixtureReadiness(fixture,rows,1,[3]),availableCount:1} as unknown as LeagueFixture;
  expect(captainFixtureStatus(f)).toMatchObject({tone:'action',action:'Find replacement',board:3});
});
test('closed invitations cannot accept availability or return as upcoming, regardless of the previous reply',()=>{
  for(const response of [null,'available','unavailable'] as const){
    const closed={...game,workflow_stage:'confirmation' as const,invitation:{...game.invitation!,selection_status:'not_selected' as const},availability:response?{response} as LeagueFixture['availability']:null};
    expect(canReplyToFixtureAvailability(closed)).toBe(false);
    expect(personalFixtureState(closed)).toBe('not_selected');
    expect(isPersonalFixtureUpcoming(closed)).toBe(false);
    const unsent={...closed,selection:{response:'awaiting',confirmation_requested_at:null} as NonNullable<LeagueFixture['selection']>};
    expect(personalFixtureState(unsent)).toBe('not_selected');
  }
});
test('a final selection request closes availability while keeping the separate confirmation action',()=>{
  const selected={...game,selection:{response:'awaiting',confirmation_requested_at:request} as NonNullable<LeagueFixture['selection']>};
  expect(canReplyToFixtureAvailability(selected)).toBe(false);
  expect(personalFixtureState(selected)).toBe('confirmation_requested');
});
test('replacement invitations remain open during confirmation, but drafts, ended and inactive fixtures do not',()=>{
  expect(canReplyToFixtureAvailability({...game,workflow_stage:'confirmation'})).toBe(true);
  for(const patch of [{status:'cancelled' as const},{status:'completed' as const},{status:'postponed' as const},{workflow_stage:'draft' as const},{starts_at:'2020-01-01T00:00:00Z'},{starts_at:'invalid'}]){
    expect(canReplyToFixtureAvailability({...game,...patch})).toBe(false);
  }
});
