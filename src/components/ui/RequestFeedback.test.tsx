import {useFocusedData} from '@/hooks/useFocusedData';
import {AppError} from '@/lib/network/errors';
import {RequestBoundary,ScreenRequests,ErrorState,requestScreenLayout} from './RequestFeedback';
jest.mock('@react-navigation/native',()=>({useFocusEffect:(effect:()=>unknown)=>require('react').useEffect(effect,[effect])}));
jest.mock('@/styles',()=>({layout:{screenGutter:20},useTheme:()=>({colors:{surface:'#202329',hairline:'#373C43'}})}));
jest.mock('./Button',()=>({Button:'Button'}));jest.mock('./Text',()=>({Text:'Text'}));
const {create,act}=jest.requireActual('react-test-renderer');
let tree:ReturnType<typeof create>;
const failed=(kind:'connection'|'permission'|'server')=>jest.fn(async()=>{throw new AppError(kind);});
function Section({load}:{load:()=>Promise<string[]>}){
 const {state,reload}=useFocusedData(load,'Failed');
 return state.status==='error'?<ErrorState state={state} onRetry={reload}/>:state.status==='ready'?<>{state.data.join(',')}</>:null;
}
function Page({loads}:{loads:Array<()=>Promise<string[]>>}){return <RequestBoundary><ScreenRequests/>{loads.map((load,i)=><Section key={i} load={load}/>)}</RequestBoundary>;}
beforeEach(()=>{jest.spyOn(console,'error').mockImplementation(()=>{});});
afterEach(async()=>{await act(()=>tree?.unmount());jest.restoreAllMocks();});
test('one outage produces one banner and one retry, while successful content remains visible',async()=>{
 const loads=[failed('connection'),failed('connection'),failed('connection'),failed('connection'),jest.fn(async()=>['Saved game'])];
 await act(async()=>{tree=create(<Page loads={loads}/>);});
 expect(tree.root.findAll((node:{type:unknown;props:Record<string,unknown>})=>typeof node.type==='string' && node.props.accessibilityRole==='alert')).toHaveLength(1);
 expect(JSON.stringify(tree.toJSON())).toContain('Saved game');
 const retry=tree.root.findByType('Button');
 await act(async()=>{await Promise.all([retry.props.onPress(),retry.props.onPress()]);});
 loads.slice(0,4).forEach(load=>expect(load).toHaveBeenCalledTimes(2));expect(loads[4]).toHaveBeenCalledTimes(1);
});
test('an independent permission failure is separate and has no pointless retry',async()=>{
 await act(async()=>{tree=create(<Page loads={[failed('connection'),failed('permission'),async()=>['Usable results']]}/>);});
 expect(tree.root.findAll((node:{type:unknown;props:Record<string,unknown>})=>typeof node.type==='string' && node.props.accessibilityRole==='alert')).toHaveLength(2);
 expect(tree.root.findAllByType('Button')).toHaveLength(1);
 expect(JSON.stringify(tree.toJSON())).toContain('Usable results');
});
test('a failed background refresh shows cached content with a non-blocking stale notice',async()=>{
 let reload!:()=>Promise<void>;
 const load=jest.fn().mockResolvedValueOnce(['Cached game']).mockRejectedValue(new AppError('server'));
 function Cached(){const request=useFocusedData<string[]>(load,'Failed');reload=request.reload;return <>{request.state.status==='ready'?request.state.data.join(','):'initial loading'}</>;}
 await act(async()=>{tree=create(<RequestBoundary><ScreenRequests/><Cached/></RequestBoundary>);});
 await act(async()=>{await reload();});
 expect(JSON.stringify(tree.toJSON())).toContain('Cached game');expect(JSON.stringify(tree.toJSON())).toContain('Showing previously loaded information.');
 expect(JSON.stringify(tree.toJSON())).not.toContain('initial loading');expect(tree.root.findAllByType('Button')).toHaveLength(1);
});

test('navigation layout factories return a boundary element without running hooks in the navigator',()=>{
 const layout=requestScreenLayout({children:'screen'});expect(layout.type).toBe(RequestBoundary);expect(layout.props.children).toBe('screen');
});

test('an outage affecting both the BFF and database has one recovery action',async()=>{
 const bff=jest.fn(async()=>{throw new AppError('server',undefined,{source:'https://bff.example'});});
 const database=jest.fn(async()=>{throw new AppError('timeout',undefined,{source:'supabase'});});
 await act(async()=>{tree=create(<Page loads={[bff,database]}/>);});
 expect(tree.root.findAllByType('Button')).toHaveLength(1);
 await act(async()=>tree.root.findByType('Button').props.onPress());
 expect(bff).toHaveBeenCalledTimes(2);expect(database).toHaveBeenCalledTimes(2);
});
