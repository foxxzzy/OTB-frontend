jest.mock('@/components/layout/BackButton',()=>({BackButton:'BackButton'}));
jest.mock('@/features/club/schedulingRepository',()=>({switchCommitment:jest.fn()}));
import { Children, isValidElement, type ReactNode } from 'react';
import { FixtureCard, FixtureReply, fixtureWhen, FixtureAvailabilityReply } from './FixtureCard';
import type { LeagueFixture } from '@/features/club/fixtureTypes';
import {switchCommitment} from '@/features/club/schedulingRepository';
import { respondToFixture, setFixtureAvailability } from '@/features/club/fixtureRepository';
import { useFocusedData } from '@/hooks/useFocusedData';
import { SelectedFixtures, partitionHomeFixtures } from '@/screens/home/components/SelectedFixtures';
jest.mock('@/hooks/useCurrentTime',()=>({useCurrentTime:()=>Date.now()}));

jest.mock('react', () => ({ ...jest.requireActual('react'), useState: (value: unknown) => [value,jest.fn()], useEffect: jest.fn(), useRef: (value: unknown) => ({current:value}) }));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:jest.fn()})}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:{accentTint:'lavender',surface:'surface',accent:'accent',hairline:'border'}})}));
jest.mock('@/features/club/fixtureRepository',()=>({respondToFixture:jest.fn(),setFixtureAvailability:jest.fn(),listMyFixtures:jest.fn()}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/screens/home/components/NextEventSection',()=>({NextEventSection:'NextEventSection'}));
type Props={children?:ReactNode;label?:string;onPress?:()=>Promise<void>;fixture?:LeagueFixture;fixtures?:LeagueFixture[];style?:{backgroundColor?:string}};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...props(child.props.children)]:[]);}
const fixture={id:'fixture',starts_at:'2030-07-01T18:30:00Z',timezone:'Europe/London',status:'scheduled',teamName:'Kingston A',opponent:'Richmond A',clubName:'Kingston',selection:{response:'awaiting',board:3,colour:'white'}} as LeagueFixture;

test('awaiting selections use theme emphasis and a reply updates the selected fixture once',async()=>{
  expect(FixtureCard({fixture,onChanged:jest.fn()}).props.style.backgroundColor).toBe('lavender');
  const changed=jest.fn();const reply=FixtureReply({fixture,onChanged:changed});
  jest.mocked(respondToFixture).mockResolvedValue(undefined);
  await props(reply).find(p=>p.label==='Confirm')!.onPress!();
  expect(respondToFixture).toHaveBeenCalledWith('fixture','confirmed',fixture.selection!.updated_at);expect(changed).toHaveBeenCalled();
  expect(fixtureWhen(fixture)).toContain('19:30');
});
test('unselected, cancelled and past fixtures cannot be confirmed',()=>{
  for(const patch of [{selection:null},{status:'cancelled' as const},{starts_at:'2020-01-01T19:30:00Z'}])expect(FixtureReply({fixture:{...fixture,...patch},onChanged:jest.fn()})).toBeNull();
  const past=FixtureCard({fixture:{...fixture,starts_at:'2020-01-01T19:30:00Z'},onChanged:jest.fn()});
  expect(props(past).some(p=>p.children==='UPCOMING FIXTURE · CONFIRMATION NEEDED')).toBe(false);
});
test('Home keeps awaiting selections prominent and moves confirmed selections to Upcoming',()=>{
  const confirmed={...fixture,id:'confirmed',selection:{...fixture.selection!,response:'confirmed' as const}};
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:[fixture,confirmed]},reload:jest.fn()} as never);
  const nodes=props(SelectedFixtures());
  expect(nodes.flatMap(p=>p.fixture?[p.fixture.id]:[])).toEqual(['fixture']);
  expect(nodes.find(p=>p.fixtures)?.fixtures?.map(f=>f.id)).toEqual(['confirmed']);
});
test('open invitations await availability; volunteering moves to Upcoming without becoming selected',async()=>{
  const open={...fixture,id:'open',selection:null,selection_mode:'open' as const,availability:null};
  expect(partitionHomeFixtures([open]).invitations.map(f=>f.id)).toEqual(['open']);
  const volunteered={...open,availability:{response:'available' as const} as NonNullable<LeagueFixture['availability']>};
  expect(partitionHomeFixtures([volunteered]).upcoming.map(f=>f.id)).toEqual(['open']);
  expect(partitionHomeFixtures([volunteered]).attention).toEqual([]);
  jest.mocked(setFixtureAvailability).mockResolvedValue(undefined);
  const changed=jest.fn();
  await props(FixtureAvailabilityReply({fixture:open,onChanged:changed})).find(p=>p.label==='Available')!.onPress!();
  expect(setFixtureAvailability).toHaveBeenCalledWith('open','available',1);
  expect(changed).toHaveBeenCalled();
});
test('unavailable selections never appear in personal Home sections, even for an open fixture',()=>{
  const declined={...fixture,selection_mode:'open' as const,selection:{...fixture.selection!,response:'declined' as const},availability:{response:'available' as const} as NonNullable<LeagueFixture['availability']>};
  expect(partitionHomeFixtures([declined])).toEqual({attention:[],invitations:[],upcoming:[]});
});
test('closed availability never renders reply buttons or a Home invitation alert from cached fixture data',()=>{
  const closed={...fixture,workflow_stage:'confirmation' as const,selection:null,selection_mode:'open' as const,invitation:{selection_status:'not_selected' as const,request_round:1} as NonNullable<LeagueFixture['invitation']>};
  for(const response of [null,'available','unavailable'] as const){
    const row={...closed,availability:response?{response} as LeagueFixture['availability']:null};
    expect(FixtureAvailabilityReply({fixture:row,onChanged:jest.fn()})).toBeNull();
    expect(partitionHomeFixtures([row])).toEqual({attention:[],invitations:[],upcoming:[]});
  }
  const unsent={...closed,selection:{...fixture.selection!,confirmation_requested_at:null}};
  expect(FixtureAvailabilityReply({fixture:unsent,onChanged:jest.fn()})).toBeNull();
  expect(partitionHomeFixtures([unsent]).invitations).toEqual([]);
});
test('final confirmation remains actionable and a reopened replacement invitation can still accept availability',()=>{
  const selected={...fixture,selection:{...fixture.selection!,confirmation_requested_at:'2030-01-01T00:00:00Z'}};
  expect(FixtureAvailabilityReply({fixture:selected,onChanged:jest.fn()})).toBeNull();
  expect(props(FixtureReply({fixture:selected,onChanged:jest.fn()})).some(p=>p.label==='Confirm')).toBe(true);
  const replacement={...fixture,workflow_stage:'confirmation' as const,selection:null,invitation:{selection_status:'pending' as const,request_round:1} as NonNullable<LeagueFixture['invitation']>};
  expect(props(FixtureAvailabilityReply({fixture:replacement,onChanged:jest.fn()})).some(p=>p.label==='Available')).toBe(true);
  expect(partitionHomeFixtures([replacement]).invitations.map(f=>f.id)).toEqual(['fixture']);
});

test('conflicting availability offers conditional interest without changing the original commitment',async()=>{
 const f={...fixture,selection:null,workflow_stage:'availability',invitation:{request_round:1,selection_status:'pending'},availability:null,
 schedulingContext:{requestId:'request',targetVersion:null,canSwitch:false,reason:null,conflicts:[{kind:'event',id:'original',starts_at:'2030-07-01T18:30:00Z',name:'Club night'}]}} as LeagueFixture;
 const nodes=props(FixtureAvailabilityReply({fixture:f,onChanged:jest.fn()}));
 expect(nodes.some(p=>p.label==='Available')).toBe(false);
 await nodes.find(p=>p.label==='I’d switch if selected')!.onPress!();
 expect(setFixtureAvailability).toHaveBeenLastCalledWith('fixture','conditional',1);
});

test('a selected conditional player switches atomically or keeps their original plans',async()=>{
 jest.clearAllMocks();
 const f={...fixture,schedulingContext:{requestId:'request',targetVersion:'version',canSwitch:true,reason:null,conflicts:[{kind:'event',id:'original',club_id:'club',name:'Club night',starts_at:'2030-07-01T18:30:00Z',ends_at:'2030-07-01T21:30:00Z',version:'old',can_view:true}]}} as LeagueFixture;
 const changed=jest.fn();const nodes=props(FixtureReply({fixture:f,onChanged:changed}));
 await nodes.find(p=>p.label==='Switch and confirm fixture')!.onPress!();
 expect(switchCommitment).toHaveBeenCalledWith('fixture','fixture',f.schedulingContext);
 expect(respondToFixture).not.toHaveBeenCalled();
 await props(FixtureReply({fixture:f,onChanged:changed})).find(p=>p.label==='Keep existing plans')!.onPress!();
 expect(respondToFixture).toHaveBeenCalledWith('fixture','declined',f.selection!.updated_at);
});

test('an invited player can change Unavailable to Available without another invitation',async()=>{
 jest.clearAllMocks();
 const f={...fixture,selection:null,workflow_stage:'availability',invitation:{request_round:3,selection_status:'pending'},availability:{response:'unavailable'}} as LeagueFixture;
 const changed=jest.fn();
 await props(FixtureAvailabilityReply({fixture:f,onChanged:changed})).find(p=>p.label==='Available')!.onPress!();
 expect(setFixtureAvailability).toHaveBeenCalledWith('fixture','available',3);
 expect(changed).toHaveBeenCalled();expect(respondToFixture).not.toHaveBeenCalled();
});

test('a declined but retained selection can switch and confirm using its current version',async()=>{
 jest.clearAllMocks();
 const f={...fixture,selection:{...fixture.selection!,response:'declined',updated_at:'2030-06-01T10:00:00Z',confirmation_requested_at:'2030-06-01T09:00:00Z'},
 schedulingContext:{requestId:'reply-change',targetVersion:'current',canSwitch:true,reason:null,conflicts:[{kind:'event',id:'original',name:'Original plans',starts_at:'2030-07-01T18:30:00Z',ends_at:'2030-07-01T22:30:00Z',version:'old',can_view:true}]}} as LeagueFixture;
 await props(FixtureReply({fixture:f,onChanged:jest.fn()})).find(p=>p.label==='Switch and confirm fixture')!.onPress!();
 expect(switchCommitment).toHaveBeenCalledWith('fixture','fixture',f.schedulingContext);
 expect(respondToFixture).not.toHaveBeenCalled();
});

test('Home availability requests reuse the confirmation card and its theme emphasis',()=>{
 const invitation={...fixture,id:'invitation',selection:null,workflow_stage:'availability',invitation:{request_round:1,selection_status:'invited'},availability:null} as unknown as LeagueFixture;
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:[invitation]},reload:jest.fn()} as never);
 const tree=SelectedFixtures();
 expect(props(tree).find(p=>p.fixture)?.fixture?.id).toBe('invitation');
 function cardTypes(node:ReactNode):unknown[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.type,...cardTypes(child.props.children)]:[]);}
 expect(cardTypes(tree)).toContain(FixtureCard);expect(cardTypes(tree)).not.toContain(FixtureAvailabilityReply);
 const card=FixtureCard({fixture:invitation,onChanged:jest.fn(),reply:true});
 expect(card.props.style.backgroundColor).toBe('lavender');
 expect(props(card).some(p=>p.children==='UPCOMING FIXTURE · AVAILABILITY REQUEST')).toBe(true);
 expect(cardTypes(card)).toContain(FixtureAvailabilityReply);
});
