import {Children,isValidElement,type ReactNode} from 'react';
import {RecentRatedGames} from './RecentRatedGames';
import {useFocusedData} from '@/hooks/useFocusedData';
import type {Game} from '@/features/games/gameTypes';
import type {EcfResult} from '@/features/ecf/archiveTypes';
const mockNavigate=jest.fn();
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate})}));
jest.mock('@/features/ecf/archiveRepository',()=>({getEcfResults:jest.fn()}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:jest.requireActual('@/styles/colors').darkColors})}));
type Props={children?:ReactNode;label?:string;tone?:string;onPress?:()=>void;onRetry?:()=>void;action?:{label:string;onPress:()=>void}};
function nodes(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...nodes(c.props.children)]:[]);}
const result=(id:string,date='2030-11-01',patch:Partial<EcfResult>={})=>({id,played_on:date,opponent_name:`Opponent ${id}`,colour:'white',result:'1-0',domain:'S',recordedGameId:null,...patch}) as EcfResult;
function ready(results:EcfResult[]){jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{linked:true,results}},reload:jest.fn()} as never);}
beforeEach(()=>jest.clearAllMocks());
test('official history loads without PGNs, deduplicates and shows the newest three with stable same-day ordering',()=>{
 ready([result('older','2030-10-01'),result('b'),result('a'),result('c'),result('a')]);
 const view=RecentRatedGames({games:[]});const props=nodes(view);
 expect(props.filter(p=>p.label==='Add moves')).toHaveLength(3);
 const opponents=props.filter(p=>Array.isArray(p.children) && p.children[0]==='vs ').map(p=>p.children);
 expect(opponents).toEqual([['vs ','Opponent a'],['vs ','Opponent b'],['vs ','Opponent c']]);
 props.find(p=>p.label==='Add moves')!.onPress!();expect(mockNavigate).toHaveBeenLastCalledWith('EcfResult',{resultId:'a'});
 props.find(p=>p.action?.label==='View history')!.action!.onPress();expect(mockNavigate).toHaveBeenLastCalledWith('MainTabs',{screen:'Games'});
});
test('a linked PGN replays its existing ID; a linked game without moves uses the attach/link flow',()=>{
 ready([result('saved','2030-11-02',{recordedGameId:'existing'}),result('empty','2030-11-01',{recordedGameId:'without-moves'})]);
 const props=nodes(RecentRatedGames({games:[{id:'existing',ecfResultId:'saved',moves:['e4']},{id:'without-moves',ecfResultId:'empty',moves:[]}] as Game[]}));
 props.find(p=>p.label==='Open game')!.onPress!();expect(mockNavigate).toHaveBeenLastCalledWith('GameDetails',{gameId:'existing'});
 props.find(p=>p.label==='View game')!.onPress!();expect(mockNavigate).toHaveBeenLastCalledWith('EcfResult',{resultId:'empty'});
});
test('official results use the owner’s perspective and preserve source review',()=>{
 ready([result('review','2030-11-01',{colour:'black',needs_review:true})]);
 const props=nodes(RecentRatedGames({games:[]}));expect(props.some(p=>p.tone==='loss' && p.children==='Loss')).toBe(true);
 props.find(p=>p.label==='Review result')!.onPress!();expect(mockNavigate).toHaveBeenLastCalledWith('EcfResult',{resultId:'review'});
});
test('empty, loading and failed official history have distinct compact states',()=>{
 ready([]);expect(JSON.stringify(RecentRatedGames({games:[]}))).toContain('No rated games available yet');
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'loading'},reload:jest.fn()} as never);
 expect(JSON.stringify(RecentRatedGames({games:[]}))).toContain('Loading rated games');
 const retry=jest.fn();jest.mocked(useFocusedData).mockReturnValue({state:{status:'error',message:'Offline'},reload:retry} as never);
 nodes(RecentRatedGames({games:[]})).find(p=>p.onRetry!==undefined)!.onRetry!();expect(retry).toHaveBeenCalled();
});
