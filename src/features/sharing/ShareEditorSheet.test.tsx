import {render,screen,fireEvent,act} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {ShareEditorSheet} from './ShareEditorSheet';
import {useFocusedData} from '@/hooks/useFocusedData';
import {previewShare,saveShare} from './sharingRepository';
import {replayGame} from '@/features/games/gameReplay';
import type {Game} from '@/features/games/gameTypes';
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('./sharingRepository',()=>({getShareEditor:jest.fn(),previewShare:jest.fn(),saveShare:jest.fn(),revokeShare:jest.fn()}));
jest.mock('@/features/club/clubRepository',()=>({listClubs:jest.fn()}));
jest.mock('@/components/ui/BottomSheet',()=>({BottomSheet:({children}:{children:React.ReactNode})=><>{children}</>}));
jest.mock('@/features/chessboard/ChessBoard',()=>{
 const {View}=jest.requireActual('react-native');
 return {ChessBoard:({fen}:{fen:string})=><View testID="share-board" accessibilityLabel={fen}/>};
});
const moves=['e4','e5','Nf3','Nc6'],close=jest.fn(),changed=jest.fn();
let canName=false,confirm=false;
const game={id:'private',moves,colour:'black',result:'1-0'} as Game;
async function show(){return render(<ThemeProvider><ShareEditorSheet game={game} onClose={close} onChanged={changed}/></ThemeProvider>);}
async function preview(){await act(()=>jest.advanceTimersByTimeAsync(200));}
beforeEach(()=>{
 jest.useFakeTimers();jest.clearAllMocks();canName=false;confirm=false;
 jest.mocked(useFocusedData).mockImplementation(()=>({state:{status:'ready',data:{context:{moves,colour:'black',result:'1-0',configuration:null,sourceRevision:'a'.repeat(32),canShareName:canName,requiresNameConfirmation:confirm},clubs:[{id:'club',name:'Club',status:'approved'}]}},reload:jest.fn()}) as never);
 jest.mocked(previewShare).mockImplementation(async(_id,input)=>({whiteDisplayName:input.shareOwnName?'Opponent':'White',blackDisplayName:input.shareOwnName?'Allowed name':'Black',startingFen:replayGame(moves)[input.startPly-1].fen,selectedMoves:moves.slice(input.startPly-1,input.endPly),startPly:input.startPly,endPly:input.endPly,result:'*',eco:null}));
 jest.mocked(saveShare).mockResolvedValue({shareId:'publication'});
});
afterEach(()=>jest.useRealTimers());
test('under-16 sharing has a locked anonymous state, no anonymity switch and defaults to all recorded moves',async()=>{
 const tree=await show();await preview();expect(screen.getByText('This game will be shared anonymously.')).toBeTruthy();expect(screen.queryByText(/To protect younger players/)).toBeNull();expect(screen.queryByText('Ordinary viewer preview')).toBeNull();expect(screen.queryByRole('switch')).toBeNull();
 expect(screen.queryByRole('button',{name:'Share Game'})).toBeNull();
 await fireEvent.press(screen.getByRole('button',{name:'Preview Game'}));
 expect(screen.getByText('White vs Black')).toBeTruthy();expect(screen.getByRole('button',{name:'Edit'})).toBeTruthy();expect(saveShare).not.toHaveBeenCalled();
 await fireEvent.press(screen.getByRole('button',{name:'Share Game'}));expect(saveShare).toHaveBeenCalledWith('private',expect.objectContaining({startPly:1,endPly:4,shareOwnName:false,expectedVersion:null}));expect(changed).toHaveBeenCalledTimes(1);await tree.unmount();
});
test('16–17 name disclosure is deliberate and the black sharer stays on the black side',async()=>{
 canName=true;confirm=true;const tree=await show();await preview();
 await fireEvent(screen.getByRole('switch',{name:'Share anonymously'}),'valueChange',false);expect(screen.getByText('Share with your name?')).toBeTruthy();expect(saveShare).not.toHaveBeenCalled();
 await fireEvent.press(screen.getByRole('button',{name:'Share My Name'}));await preview();
 await fireEvent.press(screen.getByRole('button',{name:'Preview Game'}));expect(screen.getByText('Opponent vs Allowed name')).toBeTruthy();
 await fireEvent.press(screen.getByRole('button',{name:'Share Game'}));expect(saveShare).toHaveBeenCalledWith('private',expect.objectContaining({shareOwnName:true,confirmName:true}));await tree.unmount();
});
test('the slider chooses and confirms start then end, updates the board and cannot publish an unfinished range',async()=>{
 const tree=await show();await preview();await fireEvent.press(screen.getByRole('tab',{name:'Selected moves'}));
 expect(screen.getByRole('button',{name:'Preview Game'})).toBeDisabled();
 expect(screen.queryByRole('button',{name:'Confirm end'})).toBeNull();
 await fireEvent(screen.getByRole('adjustable',{name:'Start move'}),'accessibilityAction',{nativeEvent:{actionName:'increment'}});
 expect(screen.getByTestId('share-board')).toHaveProp('accessibilityLabel',replayGame(moves)[2].fen);
 expect(screen.getByRole('adjustable',{name:'Start move'})).toHaveProp('accessibilityValue',expect.objectContaining({now:2,text:'1… e5'}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm start'}));
 expect(screen.getByRole('adjustable',{name:'End move'})).toHaveProp('accessibilityValue',expect.objectContaining({min:2,now:4}));
 expect(screen.getByRole('button',{name:'Preview Game'})).toBeDisabled();
 await fireEvent.press(screen.getByRole('button',{name:'Previous move'}));
 expect(screen.getByTestId('share-board')).toHaveProp('accessibilityLabel',replayGame(moves)[3].fen);
 await fireEvent.press(screen.getByRole('button',{name:'Confirm end'}));await preview();
 expect(previewShare).toHaveBeenLastCalledWith('private',expect.objectContaining({startPly:2,endPly:3}),expect.anything());
 expect(screen.getByRole('button',{name:'Share Game'})).toBeEnabled();
 expect(screen.getByRole('header',{name:'Preview'})).toBeTruthy();
 expect(screen.queryByRole('adjustable')).toBeNull();
 expect(screen.queryByRole('tab',{name:'Selected moves'})).toBeNull();
 expect(screen.getByTestId('share-board')).toHaveProp('accessibilityLabel',replayGame(moves)[1].fen);
 expect(screen.getByText('White vs Black')).toBeTruthy();
 expect(screen.queryByRole('button',{name:'1. e4'})).toBeNull();expect(screen.queryByRole('button',{name:'2… Nc6'})).toBeNull();
 await fireEvent.press(screen.getByRole('button',{name:'Next'}));
 expect(screen.getByTestId('share-board')).toHaveProp('accessibilityLabel',replayGame(moves)[2].fen);
 await fireEvent.press(screen.getByRole('button',{name:'Next'}));
 expect(screen.getByTestId('share-board')).toHaveProp('accessibilityLabel',replayGame(moves)[3].fen);
 expect(screen.getByRole('button',{name:'Next'})).toBeDisabled();expect(saveShare).not.toHaveBeenCalled();
 jest.mocked(saveShare).mockRejectedValueOnce(Error('Service unavailable'));await fireEvent.press(screen.getByRole('button',{name:'Share Game'}));expect(close).not.toHaveBeenCalled();expect(screen.getByRole('alert')).toBeTruthy();await tree.unmount();
});
test('one-ply ranges are valid and changing the start cannot leave the end before it',async()=>{
 const tree=await show();await preview();await fireEvent.press(screen.getByRole('tab',{name:'Selected moves'}));
 for(let i=0;i<3;i++)await fireEvent.press(screen.getByRole('button',{name:'Next move'}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm start'}));
 expect(screen.getByRole('button',{name:'Previous move'})).toBeDisabled();
 await fireEvent.press(screen.getByRole('button',{name:'Confirm end'}));await preview();
 expect(previewShare).toHaveBeenLastCalledWith('private',expect.objectContaining({startPly:4,endPly:4}),expect.anything());
 await fireEvent.press(screen.getByRole('button',{name:'Share Game'}));
 expect(saveShare).toHaveBeenCalledWith('private',expect.objectContaining({startPly:4,endPly:4}));await tree.unmount();
});
test('editing boundaries requires confirmation and Entire game restores every move',async()=>{
 const tree=await show();await preview();await fireEvent.press(screen.getByRole('tab',{name:'Selected moves'}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm start'}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm end'}));await preview();
 await fireEvent.press(screen.getByRole('button',{name:'Edit'}));
 await fireEvent.press(screen.getByRole('button',{name:'Change start'}));
 expect(screen.getByRole('button',{name:'Preview Game'})).toBeDisabled();
 await fireEvent.press(screen.getByRole('button',{name:'Next move'}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm start'}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm end'}));await preview();
 expect(previewShare).toHaveBeenLastCalledWith('private',expect.objectContaining({startPly:2,endPly:4}),expect.anything());
 await fireEvent.press(screen.getByRole('button',{name:'Edit'}));
 await fireEvent.press(screen.getByRole('tab',{name:'Entire game'}));await preview();
 expect(screen.queryByRole('button',{name:'Confirm start'})).toBeNull();
 expect(screen.getAllByTestId('share-board')).toHaveLength(1);
 expect(screen.getByRole('adjustable',{name:'Review moves'})).toHaveProp('accessibilityValue',expect.objectContaining({min:0,max:4,now:0}));
 await fireEvent.press(screen.getByRole('button',{name:'Preview Game'}));
 await fireEvent.press(screen.getByRole('button',{name:'Share Game'}));expect(saveShare).toHaveBeenCalledWith('private',expect.objectContaining({startPly:1,endPly:4}));await tree.unmount();
});
test('the Entire game and Selected moves tabs fill the sheet width',async()=>{
 const tree=await show();
 expect(screen.getByRole('tab',{name:'Entire game'})).toHaveStyle({flex:1});
 expect(screen.getByRole('tab',{name:'Selected moves'})).toHaveStyle({flex:1});await tree.unmount();
});
test('cancel never creates a publication',async()=>{const tree=await show();await fireEvent.press(screen.getByRole('button',{name:'Cancel'}));expect(close).toHaveBeenCalled();expect(saveShare).not.toHaveBeenCalled();await tree.unmount();});

test('a late named preview cannot replace a newer anonymous selection',async()=>{
 canName=true;const tree=await show();await preview();
 let finish!:(value:Awaited<ReturnType<typeof previewShare>>)=>void;
 jest.mocked(previewShare).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
 await fireEvent(screen.getByRole('switch',{name:'Share anonymously'}),'valueChange',false);await preview();
 await fireEvent(screen.getByRole('switch',{name:'Share anonymously'}),'valueChange',true);await preview();
 await fireEvent.press(screen.getByRole('button',{name:'Preview Game'}));
 await act(async()=>{finish({whiteDisplayName:'Opponent',blackDisplayName:'Stale name',startingFen:replayGame([])[0].fen,selectedMoves:moves,startPly:1,endPly:4,result:'1-0',eco:null});});
 expect(screen.getByText('White vs Black')).toBeTruthy();expect(screen.queryByText(/Stale name/)).toBeNull();await tree.unmount();
});

test('Edit preserves the selected moves and a new preview reflects the changed name setting',async()=>{
 canName=true;const tree=await show();await preview();
 await fireEvent.press(screen.getByRole('tab',{name:'Selected moves'}));
 await fireEvent.press(screen.getByRole('button',{name:'Next move'}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm start'}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm end'}));await preview();
 expect(screen.getByText('White vs Black')).toBeTruthy();
 await fireEvent.press(screen.getByRole('button',{name:'Edit'}));
 expect(screen.getByRole('adjustable',{name:'Review moves'})).toHaveProp('accessibilityValue',expect.objectContaining({min:2,max:4}));
 await fireEvent(screen.getByRole('switch',{name:'Share anonymously'}),'valueChange',false);await preview();
 await fireEvent.press(screen.getByRole('button',{name:'Preview Game'}));
 expect(screen.getByText('Opponent vs Allowed name')).toBeTruthy();
 expect(screen.queryByText('White vs Black')).toBeNull();
 expect(screen.getByTestId('share-board')).toHaveProp('accessibilityLabel',replayGame(moves)[1].fen);
 await fireEvent.press(screen.getByRole('button',{name:'Share Game'}));
 expect(saveShare).toHaveBeenCalledWith('private',expect.objectContaining({startPly:2,endPly:4,shareOwnName:true}));await tree.unmount();
});

test('the preview uses the server labels when the named sharer plays White',async()=>{
 canName=true;const tree=await show();await preview();
 jest.mocked(previewShare).mockResolvedValueOnce({whiteDisplayName:'Allowed white name',blackDisplayName:'Opponent',startingFen:replayGame(moves)[0].fen,selectedMoves:moves,startPly:1,endPly:4,result:'1-0',eco:null});
 await fireEvent(screen.getByRole('switch',{name:'Share anonymously'}),'valueChange',false);await preview();
 await fireEvent.press(screen.getByRole('button',{name:'Preview Game'}));
 expect(screen.getByText('Allowed white name vs Opponent')).toBeTruthy();expect(screen.queryByText('Opponent vs Allowed white name')).toBeNull();await tree.unmount();
});

test('a changed range waits for its own preview, with no previous board or names as placeholders',async()=>{
 const tree=await show();await preview();await fireEvent.press(screen.getByRole('tab',{name:'Selected moves'}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm start'}));
 await fireEvent.press(screen.getByRole('button',{name:'Previous move'}));
 let finish!:(value:Awaited<ReturnType<typeof previewShare>>)=>void;
 jest.mocked(previewShare).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm end'}));await preview();
 expect(screen.queryByTestId('share-board')).toBeNull();expect(screen.queryByText('White vs Black')).toBeNull();
 expect(screen.getByRole('button',{name:'Share Game'})).toBeDisabled();expect(screen.getByRole('button',{name:'Edit'})).toBeEnabled();
 await act(async()=>finish({whiteDisplayName:'White',blackDisplayName:'Black',startingFen:replayGame(moves)[0].fen,selectedMoves:moves.slice(0,3),startPly:1,endPly:3,result:'*',eco:null}));
 expect(screen.getByTestId('share-board')).toBeTruthy();expect(screen.getByRole('button',{name:'Share Game'})).toBeEnabled();
 await tree.unmount();
});

test('preview failure offers retry and editing without publishing or leaving an endless placeholder',async()=>{
 const tree=await show();await preview();await fireEvent.press(screen.getByRole('tab',{name:'Selected moves'}));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm start'}));
 await fireEvent.press(screen.getByRole('button',{name:'Previous move'}));
 jest.mocked(previewShare).mockRejectedValueOnce(Error('The service is temporarily unavailable.'));
 await fireEvent.press(screen.getByRole('button',{name:'Confirm end'}));await preview();
 expect(screen.getByRole('alert')).toBeTruthy();expect(screen.getByRole('button',{name:'Share Game'})).toBeDisabled();expect(saveShare).not.toHaveBeenCalled();
 await fireEvent.press(screen.getByRole('button',{name:'Retry preview'}));await preview();
 expect(screen.queryByRole('alert')).toBeNull();expect(screen.getByText('White vs Black')).toBeTruthy();
 await fireEvent.press(screen.getByRole('button',{name:'Cancel'}));expect(saveShare).not.toHaveBeenCalled();expect(close).toHaveBeenCalledTimes(1);await tree.unmount();
});
