import {Children,isValidElement,type ReactNode} from 'react';
import type {RootScreenProps} from '@/app/navigation/routes';
import {CaptainScreen} from './CaptainScreen';
import {useFocusedData} from '@/hooks/useFocusedData';
jest.mock('@/hooks/useCurrentTime',()=>({useCurrentTime:()=>Date.now()}));
let mockHistory=false,mockIndex=0;
const mockSetters:jest.Mock[]=[];
const mockNavigate=jest.fn();
jest.mock('react',()=>({...jest.requireActual('react'),useRef:(v:unknown)=>({current:v}),useState:(v:unknown)=>{const index=mockIndex++;const setter=jest.fn();mockSetters[index]=setter;return [index===1?mockHistory:v,setter];}}));
jest.mock('@/components/layout/BackButton',()=>({BackButton:'BackButton'}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:'ScreenHeader'}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/club/fixtureRepository',()=>({listCaptainResponsibilities:jest.fn()}));
jest.mock('./components/CaptainFixtureCard',()=>({CaptainFixtureCard:'CaptainFixtureCard'}));
type Props={children?:ReactNode;label?:string;accessibilityLabel?:string;fixture?:{id:string};onPress?:()=>void};
function props(n:ReactNode):Props[]{return Children.toArray(n).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
function text(n:ReactNode):string{return Children.toArray(n).map(c=>typeof c==='string'?c:isValidElement<Props>(c)?text(c.props.children):'').join(' ');}
function render(fixtures:unknown[],multiple=false){
  mockIndex=0;jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{teams:[{id:'team',club_id:'club',clubName:'Chess club',name:'Team A'},...(multiple?[{id:'other',club_id:'other-club',clubName:'Other club',name:'Team B'}]:[])],fixtures}},reload:jest.fn()} as never);
  const node=CaptainScreen({navigation:{navigate:mockNavigate}} as unknown as RootScreenProps<'Captain'>);
  return {nodes:props(node),words:text(node)};
}
const f={id:'later',team_id:'team',starts_at:'2030-12-10T19:30:00Z',status:'scheduled'};
beforeEach(()=>{jest.clearAllMocks();mockHistory=false;});
test('one chronological list shows each upcoming fixture once, without a separate attention section or single-team switcher',()=>{
  const {nodes,words}=render([f,{...f,id:'earlier',starts_at:'2030-11-10T19:30:00Z'},{...f,id:'cancelled',status:'cancelled'}]);
  expect(nodes.flatMap(p=>p.fixture?[p.fixture.id]:[])).toEqual(['earlier','later']);
  expect(words).not.toContain('Needs attention');expect(nodes.some(p=>p.label==='Switch team')).toBe(false);
  nodes.find(p=>p.label==='Create fixture')!.onPress!();
  expect(mockNavigate).toHaveBeenCalledWith('FixtureEdit',{clubId:'club',teamId:'team'});
});
test('multiple-team captains see all teams without switching and choose a team only when creating',()=>{
  const {nodes}=render([f,{...f,id:'other-fixture',team_id:'other',starts_at:'2030-11-10T19:30:00Z'},f],true);
  expect(nodes.flatMap(p=>p.fixture?[p.fixture.id]:[])).toEqual(['other-fixture','later']);
  expect(nodes.some(p=>p.accessibilityLabel?.includes('Switch team'))).toBe(false);
  nodes.find(p=>p.label==='Create fixture')!.onPress!();
  expect(mockSetters[0]).toHaveBeenCalledWith(true);
});
test('past fixtures are hidden behind a conditional control and shown newest first when requested',()=>{
  expect(render([f]).nodes.some(p=>p.label==='Show past fixtures')).toBe(false);
  const history=[{...f,id:'old',starts_at:'2020-11-10T19:30:00Z'},{...f,id:'recent',starts_at:'2021-11-10T19:30:00Z'}];
  expect(render(history).nodes.flatMap(p=>p.fixture?[p.fixture.id]:[])).toEqual([]);
  mockHistory=true;
  expect(render(history).nodes.flatMap(p=>p.fixture?[p.fixture.id]:[])).toEqual(['recent','old']);
});
test('running fixtures move from the active list to history at their saved end time',()=>{
 jest.useFakeTimers({now:new Date('2026-11-07T20:00:00Z')});
 const fixture={...f,starts_at:'2026-11-07T19:00:00Z',duration_minutes:120};
 expect(render([fixture]).nodes.flatMap(p=>p.fixture?[p.fixture.id]:[])).toEqual(['later']);
 jest.setSystemTime(new Date('2026-11-07T21:00:00Z'));
 const expired=render([fixture]);expect(expired.nodes.some(p=>p.label==='Show past fixtures')).toBe(true);
 expect(expired.nodes.flatMap(p=>p.fixture?[p.fixture.id]:[])).toEqual([]);
 mockHistory=true;expect(render([fixture]).nodes.flatMap(p=>p.fixture?[p.fixture.id]:[])).toEqual(['later']);
 jest.useRealTimers();
});
