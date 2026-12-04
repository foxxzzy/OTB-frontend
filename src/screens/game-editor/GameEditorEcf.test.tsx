jest.mock('expo-crypto',()=>({randomUUID:()=> '11111111-1111-4111-8111-111111111111'}));
import {Children,isValidElement,type ReactNode,type ReactElement} from 'react';
import {GameEditorScreen} from './GameEditorScreen';
import {emptyGameForm} from '@/features/games/form/gameForm';
import {useFocusedData} from '@/hooks/useFocusedData';
import {insertGame,updateGame} from '@/features/games/gameRepository';
import type {RootScreenProps} from '@/app/navigation/routes';

let mockIndex=0;let mockStates:unknown[]=[];const mockDispatch=jest.fn(),mockGoBack=jest.fn();
jest.mock('react',()=>({...jest.requireActual('react'),useEffect:jest.fn(),useRef:(v:unknown)=>({current:v}),useCallback:(fn:unknown)=>fn,
  useState:(initial:unknown)=>{const index=mockIndex++;if(!(index in mockStates))mockStates[index]=typeof initial==='function'?initial():initial;
    return [mockStates[index],(value:unknown)=>{mockStates[index]=typeof value==='function'?value(mockStates[index]):value;}];}}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:jest.fn(),dispatch:mockDispatch,goBack:mockGoBack}),StackActions:{replace:(name:string,params:unknown)=>({name,params})}}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/components/layout/FocusedScreen',()=>({FocusedScreen:'FocusedScreen'}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:'ScreenHeader'}));
jest.mock('@/features/games/gameRepository',()=>({listMyGames:jest.fn(),insertGame:jest.fn(),getMyGame:jest.fn(),updateGame:jest.fn()}));
jest.mock('@/features/ecf/archiveRepository',()=>({getEcfResult:jest.fn()}));
jest.mock('@/features/players/playerRepository',()=>({createManualPlayer:jest.fn()}));
jest.mock('@/features/games/form/GameFormFields',()=>({GameFormFields:'GameFormFields'}));
jest.mock('@/features/games/moveEntry/MoveEntryPanel',()=>({MoveEntryPanel:'MoveEntryPanel'}));
jest.mock('@/features/games/moveEntry/MoveEntryModeSheet',()=>({MoveEntryModeSheet:'MoveEntryModeSheet'}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));
jest.mock('@/utils/formatDate',()=>({...jest.requireActual('@/utils/formatDate'),todayIsoDate:()=> '2026-10-30'}));

type Props={validation?:import('@/hooks/useFormValidation').FormValidation<keyof import('@/features/games/form/gameForm').GameFormValues>;onChange?:(changes:Partial<import('@/features/games/form/gameForm').GameFormValues>)=>void;disabled?:boolean;visible?:boolean;children?:ReactNode;actions?:ReactNode;label?:string;onPress?:()=>Promise<void>|void;onChangeText?:(v:string)=>void;accessibilityLabel?:string;values?:{visibility:string};};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...props(child.props.children),...props(child.props.actions)]:[]);}
function invoke(node:ReactElement):ReactElement{return (node.type as (p:unknown)=>ReactElement)(node.props);}
beforeEach(()=>{mockStates=[];mockIndex=0;jest.clearAllMocks();});

test('ECF PGN entry reuses move validation and saves one linked private game through existing persistence',async()=>{
  const result={id:'official',played_on:'2026-10-04',opponent_name:'Eoin Fox',opponent_number:'123456',colour:'white',result:'1-0',domain:'S',event_name:'League'};
  const values={...emptyGameForm('2026-10-04'),opponent:{kind:'player',playerId:'opponent',name:'Eoin Fox'},eventName:'League'};
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{result,values}},reload:jest.fn()} as never);
  const wrapper=GameEditorScreen({route:{params:{ecfResultId:'official',attachMode:'pgn'}}} as RootScreenProps<'GameEditor'>);
  const form=invoke(wrapper);
  function render(){mockIndex=0;return props(invoke(form));}
  let nodes=render();expect(nodes.find(p=>p.values)?.values).not.toHaveProperty('visibility');
  nodes.find(p=>p.label==='Paste PGN')!.onPress!();nodes=render();
  nodes.find(p=>p.accessibilityLabel==='PGN')!.onChangeText!('[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0');
  jest.mocked(insertGame).mockResolvedValue({id:'saved'} as never);
  nodes=render();await nodes.find(p=>p.label==='Save linked game')!.onPress!();
  expect(insertGame).toHaveBeenCalledWith(expect.objectContaining({ecfResultId:'official',playedOn:'2026-10-04',result:'1-0'}),['e4','e5','Nf3','Nc6'],expect.any(String));
  expect(mockDispatch).toHaveBeenCalledWith({name:'GameDetails',params:{gameId:'saved',offerSharing:true}});
});

test('a new game can be submitted for validation and shows opponent errors before entering moves or saving',()=>{
  const form=GameEditorScreen({route:{params:{}}} as RootScreenProps<'GameEditor'>);
  function render(){mockIndex=0;return props(invoke(form));}
  let nodes=render();expect(nodes.find(p=>p.label==='Enter moves')?.disabled).toBe(false);
  nodes.find(p=>p.label==='Enter moves')!.onPress!();nodes=render();
  const fields=nodes.find(p=>p.validation)!;
  expect(fields.validation!.field('opponent').error).toBe('Choose your opponent.');
  expect(insertGame).not.toHaveBeenCalled();
  fields.onChange!({});nodes=render();
  expect(nodes.find(p=>p.validation)!.validation!.field('opponent').error).toBeTruthy();
});

test('duplicate save presses share one operation, and a failed save never offers sharing',async()=>{
 const values={...emptyGameForm('2026-10-04'),opponent:{kind:'player',playerId:'opponent',name:'Eoin Fox'}};
 const result={id:'official',played_on:'2026-10-04',opponent_name:'Eoin Fox',opponent_number:'123456',colour:'white',result:'1-0',domain:'S'};
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{result,values}},reload:jest.fn()} as never);
 const form=invoke(GameEditorScreen({route:{params:{ecfResultId:'official',attachMode:'pgn'}}} as RootScreenProps<'GameEditor'>));
 const render=()=>{mockIndex=0;return props(invoke(form));};
 let nodes=render();nodes.find(p=>p.label==='Paste PGN')!.onPress!();nodes=render();nodes.find(p=>p.accessibilityLabel==='PGN')!.onChangeText!('1. e4 e5 1-0');
 let fail!:(error:Error)=>void;jest.mocked(insertGame).mockImplementationOnce(()=>new Promise((_resolve,reject)=>{fail=reject;}));
 const save=render().find(p=>p.label==='Save linked game')!.onPress!;
 const first=save(),second=save();expect(insertGame).toHaveBeenCalledTimes(1);expect(mockDispatch).not.toHaveBeenCalled();fail(Error('Save failed'));
 await Promise.all([first,second]);expect(mockDispatch).not.toHaveBeenCalled();expect(render().some(p=>p.label==='Save linked game')).toBe(true);
});

test('an existing linked game remains editable and saves metadata using the original ID without replacing its ECF link',async()=>{
 const game={id:'existing',ecfResultId:'official',playedOn:'2026-10-04',opponent:{id:'opponent',name:'Pavan Kumar',ecfCode:'123456A',fideId:null,createdBy:null},opponentUsername:null,colour:'white',result:'0-1',eventName:'League',round:null,timeControl:'90+30',ratingSystem:'ECF',playerRating:1309,opponentRating:1612,eco:null,moves:['e4','e5'],eventId:null,scanId:null,scoresheetPageCount:0};
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:game},reload:jest.fn()} as never);
 const form=invoke(GameEditorScreen({route:{params:{gameId:'existing'}}} as RootScreenProps<'GameEditor'>));
 mockIndex=0;const nodes=props(invoke(form));
 expect(nodes.some(p=>p.children==='These changes update your recorded game, not the official ECF result. The ECF link is kept.')).toBe(true);
 jest.mocked(updateGame).mockResolvedValue(game as never);
 await nodes.find(p=>p.label==='Save game')!.onPress!();
 expect(updateGame).toHaveBeenCalledWith('existing',expect.objectContaining({result:'0-1',eventName:'League'}));
 expect(updateGame).toHaveBeenCalledWith('existing',expect.not.objectContaining({ecfResultId:null}));
 expect(insertGame).not.toHaveBeenCalled();expect(mockDispatch).not.toHaveBeenCalled();expect(mockGoBack).toHaveBeenCalledTimes(1);
});
