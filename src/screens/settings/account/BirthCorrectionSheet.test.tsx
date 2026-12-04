import {act,fireEvent,render,screen} from '@testing-library/react-native';
import {Platform} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {DateTimePickerAndroid} from '@react-native-community/datetimepicker';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {supabase} from '@/lib/supabase/client';
import {BirthCorrectionSheet} from '@/features/profile/BirthCorrectionSheet';
import {PrivacySettingsScreen} from '../privacy/PrivacySettingsScreen';
import {AccountSettingsScreen} from './AccountSettingsScreen';
const mockUpdate=jest.fn(),mockToast=jest.fn(),mockClose=jest.fn();
const mockProfile={id:'synthetic-account',username:'synthetic_player',displayName:'Synthetic Player',playerId:null,ecfCode:'123456A',fideId:null,notificationsEnabled:false};
jest.mock('@/lib/supabase/client',()=>({supabase:{rpc:jest.fn()}}));
jest.mock('@/features/profile/useProfile',()=>({useProfile:()=>({state:{status:'ready',profile:mockProfile},updateSettings:mockUpdate})}));
jest.mock('@/features/auth/useAuth',()=>({useAuth:()=>({state:{status:'signedIn',user:{id:'synthetic-account',email:'synthetic@regression.invalid',created_at:'2026-01-01T00:00:00Z'}},changeEmail:jest.fn(),deleteAccount:jest.fn()})}));
jest.mock('@/features/profile/useUsernameStatus',()=>({useUsernameStatus:()=>({state:'unchanged'})}));
jest.mock('@/features/club/WorkspaceProvider',()=>({useWorkspace:()=>({mode:'user'})}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({canGoBack:()=>true,goBack:jest.fn(),navigate:jest.fn()})}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>mockToast}));
jest.mock('@react-native-community/datetimepicker',()=>({__esModule:true,default:'NativePicker',DateTimePickerAndroid:{open:jest.fn()}}));
jest.mock('@/components/ui/BottomSheet',()=>({BottomSheet:({visible,children,title,onClose}:{visible:boolean;children:React.ReactNode;title:string;onClose:()=>void})=>{
 const {Text,Pressable}=require('react-native');
 return visible?<><Text>{title}</Text><Pressable accessibilityRole="button" accessibilityLabel="Dismiss sheet" onPress={onClose}><Text>Close</Text></Pressable>{children}</>:null;
}}));
const show=(element:React.ReactNode)=>render(<SafeAreaProvider initialMetrics={{frame:{x:0,y:0,width:320,height:568},insets:{top:20,left:0,right:0,bottom:10}}}><ThemeProvider>{element}</ThemeProvider></SafeAreaProvider>);
beforeEach(()=>{jest.clearAllMocks();jest.replaceProperty(Platform,'OS','android');jest.mocked(supabase.rpc).mockResolvedValue({error:null} as never);});
afterEach(()=>jest.restoreAllMocks());
async function chooseDate(date='2010-05-17'){
 await fireEvent.press(screen.getByRole('button',{name:/^Correct date of birth:/}));
 const dialog=jest.mocked(DateTimePickerAndroid.open).mock.calls.at(-1)![0];const value=new Date(date+'T12:00:00Z');
 await act(()=>dialog.onValueChange!({nativeEvent:{timestamp:value.getTime(),utcOffset:0}},value));
}
async function fill(){await chooseDate();await fireEvent.changeText(screen.getByLabelText('Reason for correction'),'I entered the wrong date during setup.');}

test('Account hides the complete form until Change date of birth opens it; cancel clears it',async()=>{
 await show(<AccountSettingsScreen/>);expect(screen.queryByLabelText('Reason for correction')).toBeNull();
 await fireEvent.press(screen.getByText('Change date of birth'));await fill();
 expect(screen.getByTestId('birth-correction-scroll')).toBeTruthy();
 await fireEvent.scroll(screen.getByTestId('birth-correction-scroll'),{nativeEvent:{contentOffset:{y:300}}});
 await fireEvent.press(screen.getByRole('button',{name:'Cancel'}));expect(screen.queryByLabelText('Reason for correction')).toBeNull();
 await fireEvent.press(screen.getByText('Change date of birth'));expect(screen.getByLabelText('Reason for correction').props.value).toBe('');expect(supabase.rpc).not.toHaveBeenCalled();
});
test('Privacy no longer includes the correction form or its entry point',async()=>{
 await show(<PrivacySettingsScreen/>);expect(screen.queryByLabelText('Reason for correction')).toBeNull();expect(screen.queryByText('Change date of birth')).toBeNull();
});
test('a date and meaningful reason are required before storing a request',async()=>{
 await show(<BirthCorrectionSheet onClose={mockClose}/>);
 await fireEvent.press(screen.getByRole('button',{name:'Request correction'}));expect(screen.getByText('Choose your full date of birth.')).toBeTruthy();expect(supabase.rpc).not.toHaveBeenCalled();
 await chooseDate();await fireEvent.changeText(screen.getByLabelText('Reason for correction'),'short');await fireEvent.press(screen.getByRole('button',{name:'Request correction'}));
 expect(screen.getByText('Explain the mistake in at least 10 characters.')).toBeTruthy();expect(supabase.rpc).not.toHaveBeenCalled();
});
test('successful submission saves the existing RPC payload without directly changing the profile',async()=>{
 await show(<BirthCorrectionSheet onClose={mockClose}/>);await fill();await fireEvent.press(screen.getByRole('button',{name:'Request correction'}));
 expect(supabase.rpc).toHaveBeenCalledWith('request_birth_date_correction',{p_birth_date:'2010-05-17',p_reason:'I entered the wrong date during setup.'});
 expect(screen.getByText('Request saved')).toBeTruthy();expect(screen.getByText(/stay unchanged until it is approved/)).toBeTruthy();expect(mockUpdate).not.toHaveBeenCalled();
 expect(screen.queryByRole('button',{name:'Request correction'})).toBeNull();await fireEvent.press(screen.getByRole('button',{name:'Done'}));expect(mockClose).toHaveBeenCalledTimes(1);
});
test('rapid submissions share one request and cannot dismiss the pending sheet',async()=>{
 let finish!:(result:unknown)=>void;jest.mocked(supabase.rpc).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}) as never);
 await show(<BirthCorrectionSheet onClose={mockClose}/>);await fill();await fireEvent.press(screen.getByRole('button',{name:'Request correction'}));
 await fireEvent.press(screen.getByRole('button',{name:'Saving request…'}));await fireEvent.press(screen.getByRole('button',{name:'Dismiss sheet'}));
 expect(supabase.rpc).toHaveBeenCalledTimes(1);expect(mockClose).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'Cancel'})).toBeDisabled();
 await act(()=>finish({error:null}));expect(screen.getByText('Request saved')).toBeTruthy();
});
test('a failed or already pending request keeps the entered information and explains the problem',async()=>{
 jest.mocked(supabase.rpc).mockResolvedValueOnce({error:{code:'23505',message:'duplicate'}} as never);
 await show(<BirthCorrectionSheet onClose={mockClose}/>);await fill();await fireEvent.press(screen.getByRole('button',{name:'Request correction'}));
 expect(screen.getByText(/already have a correction awaiting review/)).toBeTruthy();expect(screen.getByLabelText('Reason for correction').props.value).toBe('I entered the wrong date during setup.');
 expect(screen.queryByText('Request saved')).toBeNull();expect(mockClose).not.toHaveBeenCalled();
});
test('unmounting a pending request does not update or close another screen',async()=>{
 let finish!:(result:unknown)=>void;jest.mocked(supabase.rpc).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}) as never);
 const tree=await show(<BirthCorrectionSheet onClose={mockClose}/>);await fill();await fireEvent.press(screen.getByRole('button',{name:'Request correction'}));await tree.unmount();
 await act(()=>finish({error:null}));expect(mockClose).not.toHaveBeenCalled();expect(mockToast).not.toHaveBeenCalled();
});

test('Account groups the complete data download next to deletion and opens it only when requested',async()=>{
 await show(<AccountSettingsScreen/>);expect(screen.getByText('Your account data')).toBeTruthy();expect(screen.getByText('Delete account')).toBeTruthy();expect(screen.queryByLabelText('Current password')).toBeNull();
 await fireEvent.press(screen.getByText('Download all my data'));expect(screen.getByLabelText('Current password')).toBeTruthy();expect(screen.getByRole('button',{name:'Download my data'})).toBeTruthy();
});
