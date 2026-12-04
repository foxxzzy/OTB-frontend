import {Platform} from 'react-native';
import {DateTimePickerAndroid} from '@react-native-community/datetimepicker';
import {render,screen,fireEvent,act} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {ProfileSetupScreen} from './ProfileSetupScreen';
import {useLoadedProfile} from '@/features/profile/useProfile';
import {prepareChessIds} from '@/features/profile/chessIds';
import {useUsernameStatus} from '@/features/profile/useUsernameStatus';
import {supabase} from '@/lib/supabase/client';
import type {Profile} from '@/features/profile/profileTypes';
jest.mock('@react-native-community/datetimepicker',()=>({__esModule:true,default:'NativePicker',DateTimePickerAndroid:{open:jest.fn()}}));
const mockUpdate=jest.fn(async()=>({ok:true}));const mockNavigate=jest.fn();
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate,goBack:jest.fn()})}));
jest.mock('@/features/auth/useAuth',()=>({useAuth:()=>({signOut:jest.fn()})}));
jest.mock('@/features/profile/useProfile',()=>({useLoadedProfile:jest.fn(),useProfile:()=>({updateSettings:mockUpdate})}));
jest.mock('@/features/profile/useUsernameStatus',()=>({useUsernameStatus:jest.fn(()=>({state:'unchanged'}))}));
jest.mock('@/features/profile/chessIds',()=>({...jest.requireActual('@/features/profile/chessIds'),prepareChessIds:jest.fn()}));
jest.mock('@/lib/supabase/client',()=>({supabase:{rpc:jest.fn(async()=>({error:null}))}}));
jest.mock('@/components/layout/FocusedScreen',()=>({FocusedScreen:({children,actions}:{children:React.ReactNode;actions:React.ReactNode})=><>{children}{actions}</>}));
const profile:Profile={id:'existing-user',username:'player',displayName:'Existing Player',ecfCode:null,playerId:null,fideId:null,notificationsEnabled:false,onboarding:{birthComplete:false,ecfComplete:false}};
beforeEach(()=>{jest.replaceProperty(Platform,'OS','android');jest.clearAllMocks();jest.mocked(useUsernameStatus).mockReturnValue({state:'unchanged'});jest.mocked(useLoadedProfile).mockReturnValue(profile);});
afterEach(()=>jest.restoreAllMocks());
async function chooseBirthDate(date:string){
 await fireEvent.press(screen.getByRole('button',{name:/^Date of birth:/}));
 const dialog=jest.mocked(DateTimePickerAndroid.open).mock.calls.at(-1)![0];
 const value=new Date(date+'T12:00:00Z');
 await act(()=>dialog.onValueChange!({nativeEvent:{timestamp:value.getTime(),utcOffset:0}},value));
}
test('existing users supply only missing birth and ECF fields, with no sharing step or skip',async()=>{
 await render(<ThemeProvider><ProfileSetupScreen/></ThemeProvider>);
 expect(screen.queryByLabelText('Username')).toBeNull();expect(screen.queryByText('Skip for now')).toBeNull();
 await fireEvent.press(screen.getByRole('button',{name:'Continue'}));expect(supabase.rpc).not.toHaveBeenCalled();
 await chooseBirthDate('2012-01-17');
 await fireEvent.press(screen.getByRole('button',{name:'Continue'}));
 await fireEvent.press(screen.getByRole('button',{name:'Look up ECF'}));expect(screen.getByText('Enter your ECF rating code.')).toBeTruthy();expect(prepareChessIds).not.toHaveBeenCalled();
 jest.mocked(prepareChessIds).mockResolvedValue({ok:true,ecfCode:'123456A',fideId:null,checks:{ecfCode:{status:'valid',name:'Chess Record'},fideId:null}});
 await fireEvent.changeText(screen.getByLabelText('ECF rating code'),'123456A');
 await fireEvent.press(screen.getByRole('button',{name:'Look up ECF'}));expect(screen.getByText(/ECF record: Chess Record/)).toBeTruthy();expect(mockUpdate).not.toHaveBeenCalled();
 await fireEvent.press(screen.getByRole('button',{name:'Finish'}));
 expect(supabase.rpc).toHaveBeenCalledWith('set_my_birth_date',{p_birth_date:'2012-01-17',p_expected_user:'existing-user'});expect(mockUpdate).toHaveBeenCalledWith({ecfCode:'123456A',fideId:null});
});
test('a restarted account with birth already saved asks only for ECF; logout/support/privacy/account options remain reachable',async()=>{
 jest.mocked(useLoadedProfile).mockReturnValue({...profile,onboarding:{birthComplete:true,ecfComplete:false}});
 await render(<ThemeProvider><ProfileSetupScreen/></ThemeProvider>);
 expect(screen.queryByRole('button',{name:/^Date of birth:/})).toBeNull();expect(screen.getByLabelText('ECF rating code')).toBeTruthy();
 await fireEvent.press(screen.getByRole('button',{name:'Help and support'}));expect(mockNavigate).toHaveBeenCalledWith('Help');
 await fireEvent.press(screen.getByRole('button',{name:'Privacy information'}));expect(mockNavigate).toHaveBeenCalledWith('PrivacySettings');
 await fireEvent.press(screen.getByRole('button',{name:'Account options'}));expect(mockNavigate).toHaveBeenCalledWith('AccountSettings');
});

test('a known taken username cannot advance the existing name step',async()=>{
 jest.mocked(useLoadedProfile).mockReturnValue({...profile,username:''});jest.mocked(useUsernameStatus).mockReturnValue({state:'taken'});
 await render(<ThemeProvider><ProfileSetupScreen/></ThemeProvider>);
 await fireEvent.changeText(screen.getByLabelText('Username'),'another_player');
 await fireEvent.press(screen.getByRole('button',{name:'Continue'}));
 expect(screen.getByText('That username is taken. Try another.')).toBeTruthy();expect(screen.queryByRole('button',{name:/^Date of birth:/})).toBeNull();expect(mockUpdate).not.toHaveBeenCalled();
});

test('an existing ECF-linked account missing only birth information keeps its chess references untouched',async()=>{
 jest.mocked(useLoadedProfile).mockReturnValue({...profile,ecfCode:'123456A',playerId:'same-external-record',onboarding:{birthComplete:false,ecfComplete:true}});
 await render(<ThemeProvider><ProfileSetupScreen/></ThemeProvider>);
 expect(screen.queryByLabelText('ECF rating code')).toBeNull();
 await chooseBirthDate('1990-07-21');
 await fireEvent.press(screen.getByRole('button',{name:'Finish'}));
 expect(supabase.rpc).toHaveBeenCalledWith('set_my_birth_date',{p_birth_date:'1990-07-21',p_expected_user:'existing-user'});
 expect(mockUpdate).toHaveBeenCalledWith({});expect(prepareChessIds).not.toHaveBeenCalled();
});

test('birthday picker permits historical days but cannot select a future birthday',async()=>{
 jest.mocked(useLoadedProfile).mockReturnValue({...profile,onboarding:{birthComplete:false,ecfComplete:true}});
 await render(<ThemeProvider><ProfileSetupScreen/></ThemeProvider>);
 await fireEvent.press(screen.getByRole('button',{name:/^Date of birth:/}));
 const dialog=jest.mocked(DateTimePickerAndroid.open).mock.calls.at(-1)![0];
 expect(dialog.mode).toBe('date');expect(dialog.minimumDate).toBeDefined();expect(dialog.maximumDate?.toISOString().slice(0,10)).toBe(new Date().toISOString().slice(0,10));
 expect(dialog.minimumDate!.getUTCFullYear()).toBe(new Date().getUTCFullYear()-120);
 const future=new Date();future.setUTCFullYear(future.getUTCFullYear()+1);
 await act(()=>dialog.onValueChange!({nativeEvent:{timestamp:future.getTime(),utcOffset:0}},future));
 await fireEvent.press(screen.getByRole('button',{name:'Finish'}));
 expect(supabase.rpc).toHaveBeenCalledWith('set_my_birth_date',{p_birth_date:new Date().toISOString().slice(0,10),p_expected_user:'existing-user'});
});


test('privacy and terms can be read before completing the required profile fields',async()=>{
 await render(<ThemeProvider><ProfileSetupScreen/></ThemeProvider>);
 await fireEvent.press(screen.getByRole('button',{name:'Privacy Policy'}));
 expect(mockNavigate).toHaveBeenCalledWith('LegalDocument',{documentId:'privacy'});
 await fireEvent.press(screen.getByRole('button',{name:'Terms of Use'}));
 expect(mockNavigate).toHaveBeenCalledWith('LegalDocument',{documentId:'terms'});
 await fireEvent.press(screen.getByRole('button',{name:'Junior Privacy Guide'}));expect(mockNavigate).toHaveBeenCalledWith('LegalDocument',{documentId:'children'});
 expect(supabase.rpc).not.toHaveBeenCalled();expect(mockUpdate).not.toHaveBeenCalled();
});
