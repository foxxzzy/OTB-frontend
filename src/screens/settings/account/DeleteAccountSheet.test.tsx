import {render,screen,fireEvent,act} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {useAuth} from '@/features/auth/useAuth';
import {DeleteAccountSheet} from './DeleteAccountSheet';
jest.mock('@/features/auth/useAuth',()=>({useAuth:jest.fn()}));
jest.mock('@/components/ui/BottomSheet',()=>({BottomSheet:({visible,children}:{visible:boolean;children:React.ReactNode})=>visible?<>{children}</>:null}));
const mockToast=jest.fn();jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>mockToast}));
const remove=jest.fn();const close=jest.fn();
beforeEach(()=>{jest.clearAllMocks();jest.mocked(useAuth).mockReturnValue({deleteAccount:remove} as never);});
const show=()=>render(<ThemeProvider><DeleteAccountSheet visible onClose={close}/></ThemeProvider>);
async function fill(){await fireEvent.changeText(screen.getByLabelText('Current password'),'correct password');await fireEvent.changeText(screen.getByLabelText('Type DELETE to confirm'),'DELETE');}
test('deletion needs both the password and explicit typed confirmation',async()=>{
 await show();await fireEvent.press(screen.getByRole('button',{name:'Delete account'}));expect(screen.getByText('Enter your current password.')).toBeTruthy();expect(remove).not.toHaveBeenCalled();
 await fireEvent.changeText(screen.getByLabelText('Current password'),'correct password');await fireEvent.press(screen.getByRole('button',{name:'Delete account'}));expect(screen.getByText('Type DELETE to confirm.')).toBeTruthy();expect(remove).not.toHaveBeenCalled();
 await fireEvent.press(screen.getByRole('button',{name:'Keep my account'}));expect(close).toHaveBeenCalled();expect(remove).not.toHaveBeenCalled();
});
test('server errors preserve the confirmation sheet for correction and retry',async()=>{
 remove.mockResolvedValue({ok:false,message:'Transfer ownership or delete the clubs you own before deleting your account.'});await show();await fill();await fireEvent.press(screen.getByRole('button',{name:'Delete account'}));
 expect(screen.getByText(/Transfer ownership/)).toBeTruthy();expect(close).not.toHaveBeenCalled();expect(mockToast).not.toHaveBeenCalled();
});
test('repeated taps share one request and a confirmed deletion closes the sheet',async()=>{
 let finish!:(value:{ok:true})=>void;remove.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));await show();await fill();
 await fireEvent.press(screen.getByRole('button',{name:'Delete account'}));expect(screen.getByRole('button',{name:'Deleting account…'})).toBeDisabled();
 await fireEvent.press(screen.getByRole('button',{name:'Deleting account…'}));expect(remove).toHaveBeenCalledTimes(1);expect(remove).toHaveBeenCalledWith('correct password','DELETE');
 await act(async()=>{finish({ok:true});});expect(close).toHaveBeenCalledTimes(1);expect(mockToast).toHaveBeenCalledWith('Your account has been deleted.');
});
test('unmounting during deletion does not leave a state update or dismiss another screen',async()=>{
 let finish!:(value:{ok:true})=>void;remove.mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));const tree=await show();await fill();await fireEvent.press(screen.getByRole('button',{name:'Delete account'}));await tree.unmount();
 await act(async()=>{finish({ok:true});});expect(close).not.toHaveBeenCalled();
});
