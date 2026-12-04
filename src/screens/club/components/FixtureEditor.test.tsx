import {Children,isValidElement,type ReactNode} from 'react';
import {FixtureEditor} from './FixtureEditor';
import type {ClubTeam,LeagueFixture} from '@/features/club/fixtureTypes';
import {saveFixture} from '@/features/club/fixtureRepository';
let mockIndex=0;let mockStates:unknown[]=[];
jest.mock('react',()=>({...jest.requireActual('react'),useEffect:jest.fn(),useRef:(v:unknown)=>({current:v}),useState:(v:unknown)=>{const i=mockIndex++;if(!(i in mockStates))mockStates[i]=typeof v==='function'?v():v;return [mockStates[i],(next:unknown)=>{mockStates[i]=typeof next==='function'?next(mockStates[i]):next;}];}}));
beforeEach(()=>{jest.clearAllMocks();mockIndex=0;mockStates=[];});
jest.mock('@/components/ui/DateField',()=>({DateField:'DateField'}));
jest.mock('@/features/club/fixtureRepository',()=>({saveFixture:jest.fn()}));
jest.mock('./FixtureDeleteAction',()=>({FixtureDeleteAction:'FixtureDeleteAction'}));
type Props={children?:ReactNode;label?:string;error?:string;disabled?:boolean;value?:string;minimum?:string;onChange?:(value:string)=>void;onChangeText?:(value:string)=>void;onPress?:()=>Promise<void>};
function props(n:ReactNode):Props[]{return Children.toArray(n).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
test('essential fields and end time are visible; optional information is behind More details with no single-team selector',async()=>{
  const f={id:'fixture',team_id:'team',opponent:'Visitors',starts_at:'2030-11-09T19:30:00Z',venue:'Club hall',expected_boards:4,status:'scheduled',duration_minutes:180,updated_at:'version'} as LeagueFixture;
  const nodes=props(FixtureEditor({clubId:'club',teams:[{id:'team',name:'Team A',canManage:true} as ClubTeam],fixture:f,fixtures:[],captainOnly:true,onSaved:jest.fn(),onClose:jest.fn()}));
  const labels=nodes.map(p=>p.label);
  expect(labels).toEqual(expect.arrayContaining(['Opponent team','Venue / location','Number of boards','Match end date and time · UK','More details']));
  expect(labels).not.toContain('League / competition');expect(labels).not.toContain('Full address');expect(labels).not.toContain('Team A');
  jest.mocked(saveFixture).mockResolvedValue({id:'fixture'});
  await nodes.find(p=>p.label==='Save fixture')!.onPress!();
  expect(saveFixture).toHaveBeenCalledWith('club',expect.objectContaining({team_id:'team',captain_only:true,duration_minutes:180,updated_at:'version'}),'fixture');
});

test('Save highlights all missing fixture fields and correction clears only the corrected error without writing to the database',async()=>{
  const render=()=>{mockIndex=0;return props(FixtureEditor({clubId:'club',teams:[{id:'team',name:'Team A',canManage:true} as ClubTeam],fixtures:[],onSaved:jest.fn(),onClose:jest.fn()}));};
  let nodes=render();const save=nodes.find(p=>p.label==='Save draft')!;
  expect(save.disabled).toBe(false);await save.onPress!();expect(saveFixture).not.toHaveBeenCalled();
  nodes=render();
  for(const label of ['Opponent team','Match date and start time · UK','Venue / location','Number of boards'])expect(nodes.find(p=>p.label===label)?.error).toBeTruthy();
  nodes.find(p=>p.label==='Opponent team')!.onChangeText!('Visitors');nodes=render();
  expect(nodes.find(p=>p.label==='Opponent team')?.error).toBeUndefined();expect(nodes.find(p=>p.label==='Venue / location')?.error).toBeTruthy();
});

const team={id:'team',name:'Team A',canManage:true} as ClubTeam;
function newEditor(fixture?:LeagueFixture){mockIndex=0;return props(FixtureEditor({clubId:'club',teams:[team],fixtures:[],fixture,onSaved:jest.fn(),onClose:jest.fn()}));}
test('a start date seeds an editable end one hour later, including overnight matches',()=>{
 let nodes=newEditor();nodes.find(p=>p.label==='Match date and start time · UK')!.onChange!('2030-11-05T23:30:00Z');
 nodes=newEditor();expect(nodes.find(p=>p.label==='Match end date and time · UK')?.value).toBe('2030-11-06T00:30:00.000Z');
 nodes.find(p=>p.label==='Match end date and time · UK')!.onChange!('2030-11-06T02:30:00Z');
 nodes=newEditor();nodes.find(p=>p.label==='Match date and start time · UK')!.onChange!('2030-11-06T00:00:00Z');
 nodes=newEditor();expect(nodes.find(p=>p.label==='Match end date and time · UK')?.value).toBe('2030-11-06T02:30:00Z');
});
test('saving a chosen end persists the corresponding duration without a schema change',async()=>{
 const f={id:'fixture',team_id:'team',opponent:'Visitors',starts_at:'2030-11-09T19:30:00Z',venue:'Hall',expected_boards:4,status:'scheduled',duration_minutes:180} as LeagueFixture;
 let nodes=newEditor(f);expect(nodes.find(p=>p.label==='Match end date and time · UK')?.value).toBe('2030-11-09T22:30:00.000Z');
 nodes.find(p=>p.label==='Match end date and time · UK')!.onChange!('2030-11-09T23:00:00Z');nodes=newEditor(f);
 jest.mocked(saveFixture).mockResolvedValue({id:'fixture'});await nodes.find(p=>p.label==='Save fixture')!.onPress!();
 expect(saveFixture).toHaveBeenCalledWith('club',expect.objectContaining({duration_minutes:210}),'fixture');
});
test.each(['2030-11-09T19:00:00Z','2030-11-11T19:30:00Z','2020-11-09T22:30:00Z'])('invalid or past end %s is highlighted and never saved',async end=>{
 const f={id:'fixture',team_id:'team',opponent:'Visitors',starts_at:end.startsWith('2020')?'2020-11-09T19:30:00Z':'2030-11-09T19:30:00Z',venue:'Hall',expected_boards:4,status:'scheduled',duration_minutes:180} as LeagueFixture;
 let nodes=newEditor(f);nodes.find(p=>p.label==='Match end date and time · UK')!.onChange!(end);
 // For the past scenario change the start too, so this isn't a metadata-only historical edit.
 if(end.startsWith('2020'))nodes.find(p=>p.label==='Match date and start time · UK')!.onChange!('2020-11-09T19:45:00Z');
 if(end.startsWith('2020')){nodes=newEditor(f);nodes.find(p=>p.label==='Match end date and time · UK')!.onChange!(end);}
 nodes=newEditor(f);await nodes.find(p=>p.label==='Save fixture')!.onPress!();nodes=newEditor(f);
 expect(saveFixture).not.toHaveBeenCalled();expect(nodes.find(p=>p.label==='Match end date and time · UK')?.error).toBeTruthy();
});

test('editing metadata on a historical fixture preserves its existing end and duration',async()=>{
 const f={id:'past',team_id:'team',opponent:'Visitors',starts_at:'2020-11-09T19:30:00Z',venue:'Hall',expected_boards:4,status:'completed',duration_minutes:180} as LeagueFixture;
 const nodes=newEditor(f);jest.mocked(saveFixture).mockResolvedValue({id:'past'});
 await nodes.find(p=>p.label==='Save fixture')!.onPress!();
 expect(saveFixture).toHaveBeenCalledWith('club',expect.objectContaining({duration_minutes:180,status:'completed'}),'past');
});
