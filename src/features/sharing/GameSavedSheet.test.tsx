import {render,screen,fireEvent} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {GameSavedSheet} from './GameSavedSheet';
jest.mock('@/components/ui/BottomSheet',()=>({BottomSheet:({visible,children}:{visible:boolean;children:React.ReactNode})=>visible?<>{children}</>:null}));
test('declining the post-save prompt does not publish or open configuration',async()=>{
 const close=jest.fn(),share=jest.fn();await render(<ThemeProvider><GameSavedSheet visible onClose={close} onShare={share}/></ThemeProvider>);
 await fireEvent.press(screen.getByRole('button',{name:'Not Now'}));expect(close).toHaveBeenCalledTimes(1);expect(share).not.toHaveBeenCalled();
});
test('customise opens configuration only after a separate explicit choice',async()=>{
 const close=jest.fn(),share=jest.fn();await render(<ThemeProvider><GameSavedSheet visible onClose={close} onShare={share}/></ThemeProvider>);
 expect(share).not.toHaveBeenCalled();await fireEvent.press(screen.getByRole('button',{name:'Customise & Share'}));expect(share).toHaveBeenCalledTimes(1);expect(close).not.toHaveBeenCalled();
});
