import {act,fireEvent,render,screen} from '@testing-library/react-native';
import {BehaviourRulesScreen} from './BehaviourRulesScreen';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {acceptBehaviourRules} from '@/features/moderation/safetyRepository';
const mockReload=jest.fn(),mockSignOut=jest.fn(),mockNavigate=jest.fn();
let mockSuspended=false;
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate})}));
jest.mock('@/features/auth/useAuth',()=>({useAuth:()=>({signOut:mockSignOut})}));
jest.mock('@/features/profile/useProfile',()=>({useLoadedProfile:()=>({id:'verified-account',safety:{suspended:mockSuspended}}),useProfile:()=>({reload:mockReload})}));
jest.mock('@/features/moderation/safetyRepository',()=>({acceptBehaviourRules:jest.fn()}));
jest.mock('@/features/legal/LegalLinks',()=>({LegalLinks:()=>null}));
jest.mock('@/components/layout/FocusedScreen',()=>({FocusedScreen:({children,actions}:{children:React.ReactNode;actions:React.ReactNode})=><>{children}{actions}</>}));
beforeEach(()=>{jest.clearAllMocks();mockSuspended=false;});
test('requires an unticked conduct agreement and reloads only after the server records it',async()=>{
 let finish!:()=>void;jest.mocked(acceptBehaviourRules).mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
 await render(<ThemeProvider><BehaviourRulesScreen/></ThemeProvider>);
 expect(screen.getByRole('button',{name:'Accept and continue'})).toBeDisabled();
 await fireEvent.press(screen.getByRole('checkbox'));await fireEvent.press(screen.getByRole('button',{name:'Accept and continue'}));
 expect(acceptBehaviourRules).toHaveBeenCalledWith('verified-account');expect(mockReload).not.toHaveBeenCalled();
 await act(()=>finish());expect(mockReload).toHaveBeenCalledTimes(1);
});
test('suspension leaves data rights and appeal support accessible without a publishing action',async()=>{
 mockSuspended=true;await render(<ThemeProvider><BehaviourRulesScreen/></ThemeProvider>);
 expect(screen.getByText('Account suspended')).toBeTruthy();expect(screen.queryByRole('checkbox')).toBeNull();
 expect(screen.queryByRole('button',{name:'Accept and continue'})).toBeNull();
 await fireEvent.press(screen.getByRole('button',{name:'Export my data'}));expect(mockNavigate).toHaveBeenCalledWith('ExportData');
 await fireEvent.press(screen.getByRole('button',{name:'Account and deletion options'}));expect(mockNavigate).toHaveBeenCalledWith('AccountSettings');
});
