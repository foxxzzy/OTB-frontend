import {act,fireEvent,render,screen} from '@testing-library/react-native';
import type {ReactNode} from 'react';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {MoveEntryPanel} from './MoveEntryPanel';

// Native chessboard transport/layout are outside this state test. Move legality,
// draft state, save controls and error rendering remain the production code.
jest.mock('@/features/chessboard',()=>({ChessBoard:(props:object)=>{
 const NativeView=jest.requireActual('react-native').View;
 return <NativeView {...props} testID="native-board"/>;
}}));
jest.mock('@/components/layout/Screen',()=>{const View=jest.requireActual('react-native').View;return {Screen:({children,footer}:{children:ReactNode;footer:ReactNode})=><View>{children}{footer}</View>};});
jest.mock('@/components/layout/StickyFooter',()=>{const View=jest.requireActual('react-native').View;return {StickyFooter:({children}:{children:ReactNode})=><View>{children}</View>};});
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));

test('a failed save leaves entered moves and the current board available for an explicit retry',async()=>{
 const save=jest.fn();
 const editor=(saving:boolean,error:string|null)=><SafeAreaProvider initialMetrics={{frame:{x:0,y:0,width:390,height:844},insets:{top:0,left:0,right:0,bottom:0}}}><ThemeProvider><MoveEntryPanel header={null} title="Record moves" initialMode="board" orientation="white" result="1-0" saveLabel="Save game" isSaving={saving} error={error} onSave={save}/></ThemeProvider></SafeAreaProvider>;
 const view=await render(editor(false,null));
 await act(()=>screen.getByTestId('native-board').props.onMove('e2','e4'));
 await act(()=>screen.getByTestId('native-board').props.onMove('e7','e5'));
 const fen=screen.getByTestId('native-board').props.fen;
 await fireEvent.press(screen.getByTestId('game-save-moves'));expect(save).toHaveBeenCalledWith(['e4','e5']);
 await view.rerender(editor(true,null));
 await fireEvent.press(screen.getByTestId('game-save-moves'));expect(save).toHaveBeenCalledTimes(1);
 await view.rerender(editor(false,'The save could not be confirmed. Your moves are still here.'));
 expect(screen.getByRole('alert').props.children).toContain('Your moves are still here.');
 expect(screen.getByTestId('native-board').props.fen).toBe(fen);
 expect(screen.getByText('e4')).toBeTruthy();expect(screen.getByText('e5')).toBeTruthy();
 await fireEvent.press(screen.getByTestId('game-save-moves'));expect(save).toHaveBeenNthCalledWith(2,['e4','e5']);
});
