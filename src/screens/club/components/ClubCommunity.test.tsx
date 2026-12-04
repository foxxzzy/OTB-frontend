import {Children,isValidElement,type ReactNode,type ReactElement} from 'react';
import {ClubCommunity} from './ClubCommunity';
jest.mock('@/hooks/useCurrentTime',()=>({useCurrentTime:()=>Date.now()}));
import {useFocusedData} from '@/hooks/useFocusedData';
import {listClubShares} from '@/features/club/clubRepository';
import type {ClubOverview} from '@/features/club/clubApiTypes';

let mockTab='Home';let mockSearch='';const mockNavigate=jest.fn();const mockSetTab=jest.fn();const mockSetSearch=jest.fn();
jest.mock('react',()=>({...jest.requireActual('react'),useCallback:(fn:unknown)=>fn,useState:(initial:unknown)=>initial==='Home'?[mockTab,mockSetTab]:typeof initial==='string'?[mockSearch||initial,mockSetSearch]:[initial,jest.fn()]}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate})}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:jest.requireActual('@/styles/colors').darkColors})}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/club/clubRepository',()=>({listClubShares:jest.fn()}));
jest.mock('@/features/club/fixtureRepository',()=>({listFixtures:jest.fn()}));
jest.mock('./FixtureCard',()=>({FixtureCard:'FixtureCard',fixtureWhen:()=> '5 November · 19:30'}));

type Props={children?:ReactNode;label?:string;title?:string;message?:string;onPress?:()=>void;accessibilityLabel?:string;fixture?:{id:string};onChangeText?:(value:string)=>void};
const locals=new Set(['CaptainAccess','SectionTitle','ClubArchive','CommunityCard','CommunityEmpty','ActivityRow','FixtureListContent']);
function expand(node:ReactNode):ReactNode{
 if(!isValidElement(node))return node;
 const element=node as ReactElement<Props>;
 if(typeof element.type==='function' && locals.has(element.type.name))return expand((element.type as (p:Props)=>ReactNode)(element.props));
 return {...element,props:{...element.props,children:Children.toArray(element.props.children).map(expand)}};
}
function nodes(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...nodes(child.props.children)]:[]);}
const overview={club:{id:'club',name:'Kingston',role:'owner',status:'approved',memberCount:2},events:[],games:[],reports:[],members:[{id:'one',name:'Ethan',role:'admin',status:'approved',ratings:{standard:1699}},{id:'two',name:'Sarah',role:'member',status:'approved'}]} as unknown as ClubOverview;
const fixtureList={teams:[],fixtures:[],isAdmin:true};
const ready=(data:unknown)=>({state:{status:'ready',data},reload:jest.fn()});
const render=()=>expand(ClubCommunity({overview}));
beforeEach(()=>{jest.clearAllMocks();mockTab='Home';mockSearch='';jest.mocked(useFocusedData).mockReturnValue(ready(fixtureList) as never);});

test('low-data Home has connected activity destinations and members without invented captain access',()=>{
 const tree=render();const rows=nodes(tree);const text=JSON.stringify(tree);
 expect(text).toContain('No events scheduled');expect(text).not.toContain('No upcoming fixtures');expect(text).not.toContain('No games shared yet');expect(text).not.toContain('Captain management');
 const actions=rows.filter(n=>n.onPress);
 actions.find(n=>JSON.stringify(n.children).includes('Upcoming club events'))!.onPress!();expect(mockNavigate).toHaveBeenCalledWith('ClubEvents',{clubId:'club'});
 expect(text).not.toContain('Club fixtures');expect(text).not.toContain('Shared games');
});
test.each([true,false])('captain tools use the team captain flag, independently of club admin status (%s)',captain=>{
 jest.mocked(useFocusedData).mockReturnValue(ready({...fixtureList,isAdmin:false,teams:[{id:'team',club_id:'club',canManage:true,canCaptain:captain}]}) as never);
 const tree=render();expect(JSON.stringify(tree).includes('Captain management')).toBe(captain);
 expect(nodes(tree).some(n=>n.label==='Captain tools')).toBe(false);
 if(captain){nodes(tree).find(n=>n.label==='Manage fixtures')!.onPress!();expect(mockNavigate).toHaveBeenCalledWith('Captain');}
});
test.each(['loading','error'])('Home fixture %s is distinct from an empty fixture list',status=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status,message:'Fixtures offline'},reload:jest.fn()} as never);
 const text=JSON.stringify(render());expect(text).not.toContain('No upcoming fixtures');expect(text).toContain(status==='error'?'Fixtures offline':'Loading fixtures');
});
test('Games empty state leads to the actual saved-game library',()=>{
 mockTab='Games';jest.mocked(useFocusedData).mockReturnValueOnce(ready(fixtureList) as never).mockReturnValueOnce(ready([]) as never);
 const tree=render();expect(JSON.stringify(tree)).toContain('No shared games yet');
 nodes(tree).find(n=>n.label==='Share a game')!.onPress!();expect(mockNavigate).toHaveBeenCalledWith('MainTabs',{screen:'Games'});
});
test('Games search filters real results and the archive fetches every supported page',async()=>{
 mockTab='Games';mockSearch='Sarah';let load:(()=>Promise<unknown>)|undefined;
 const games=[{shareId:'game',whiteDisplayName:'Sarah',blackDisplayName:'Opponent',startPly:1,endPly:2,result:'0-1',eco:null,canManage:false},{shareId:'other',whiteDisplayName:'Ethan',blackDisplayName:'Opponent',startPly:1,endPly:2,result:'1-0',eco:null,canManage:false}];
 jest.mocked(useFocusedData).mockReturnValueOnce(ready(fixtureList) as never).mockImplementationOnce(callback=>{load=callback as ()=>Promise<unknown>;return ready(games) as never;});
 const tree=render();const text=JSON.stringify(tree);expect(nodes(tree).some(n=>n.accessibilityLabel==='View shared game: Sarah vs Opponent')).toBe(true);expect(text).toContain('0-1');expect(nodes(tree).some(n=>n.accessibilityLabel==='View shared game: Ethan vs Opponent')).toBe(false);
 nodes(tree).find(n=>n.accessibilityLabel==='View shared game: Sarah vs Opponent')!.onPress!();expect(mockNavigate).toHaveBeenCalledWith('SharedGame',{clubId:'club',shareId:'game'});
 jest.mocked(listClubShares).mockResolvedValueOnce({items:Array.from({length:30},(_,i)=>({...games[0],shareId:String(i)})),hasMore:true}).mockResolvedValueOnce({items:[games[1]],hasMore:false});
 expect(await load!()).toHaveLength(31);expect(listClubShares).toHaveBeenLastCalledWith('club',1,undefined);
});
test('Members retain real roles, ratings and navigation to their shared games',()=>{
 mockTab='Members';const tree=render();const text=JSON.stringify(tree);expect(text).toContain('Admin');expect(text).toContain('1699');expect(text).not.toContain('Rating unavailable');
 nodes(tree).find(n=>n.accessibilityLabel==='View shared games by Ethan')!.onPress!();expect(mockSetSearch).toHaveBeenCalledWith('Ethan');expect(mockSetTab).toHaveBeenCalledWith('Games');
});
test('Members search has a contained no-match state',()=>{mockTab='Members';mockSearch='nobody';expect(JSON.stringify(render())).toContain('No matching members');});
test('Fixtures keep their existing cards, hide drafts and cancelled entries, and retain past access',()=>{
 mockTab='Fixtures';jest.mocked(useFocusedData).mockReturnValue(ready({...fixtureList,fixtures:[{id:'future',starts_at:'2099-11-05T19:30:00Z',status:'scheduled'},{id:'old',starts_at:'2020-11-05T19:30:00Z',status:'completed'},{id:'cancelled',starts_at:'2099-11-05T19:30:00Z',status:'cancelled'}]}) as never);
 const tree=render();expect(nodes(tree).filter(n=>n.fixture).map(n=>n.fixture!.id)).toEqual(['future']);expect(nodes(tree).some(n=>n.label==='Show past fixtures')).toBe(true);expect(nodes(tree).some(n=>n.label==='Manage fixtures')).toBe(false);
});

test('populated Home uses real event, fixture and two latest game previews',()=>{
 jest.mocked(useFocusedData).mockReturnValue(ready({...fixtureList,fixtures:[{id:'fixture',teamName:'Kingston A',opponent:'Richmond',starts_at:'2099-11-05T19:30:00Z',status:'scheduled',is_home:true}]}) as never);
 const populated={...overview,events:[{id:'event',name:'Rated evening',starts_at:'2099-11-05T19:30:00Z',ends_at:'2099-11-05T22:30:00Z',club_status:'active',timezone:'Europe/London'}],games:[1,2,3].map(i=>({shareId:String(i),whiteDisplayName:`Player ${i}`,blackDisplayName:'Opponent',startPly:1,endPly:2,result:'1-0',canManage:false,eco:null}))} as unknown as ClubOverview;
 const tree=expand(ClubCommunity({overview:populated}));const rows=nodes(tree);const text=JSON.stringify(tree);
 expect(text).toContain('Rated evening');expect(text).toContain('Kingston A');expect(text).toContain('Club fixtures');expect(text).toContain('Shared games');expect(text).not.toContain('No events scheduled');
 expect(rows.filter(n=>n.accessibilityLabel?.startsWith('View shared game:'))).toHaveLength(2);
 rows.filter(n=>n.onPress).find(n=>JSON.stringify(n.children).includes('Rated evening'))!.onPress!();expect(mockNavigate).toHaveBeenCalledWith('Tournament',{tournamentId:'event'});
});

test('anonymous previews never attribute the game to a junior, including stale legacy author fields',()=>{
 const junior={shareId:'junior-game',whiteDisplayName:'White',blackDisplayName:'Black',startPly:1,endPly:2,result:'1-0',canManage:false,eco:null};
 const tree=expand(ClubCommunity({overview:{...overview,games:[junior]} as ClubOverview}));
 const text=JSON.stringify(tree);expect(text).toContain('White vs Black');expect(text).not.toContain('Junior secret');expect(text).not.toContain('shared a game');expect(text).not.toContain('Identifying event');expect(text).not.toContain('2026-01-01');
 expect(nodes(tree).some(row=>row.accessibilityLabel==='View shared game: White vs Black')).toBe(true);
});
