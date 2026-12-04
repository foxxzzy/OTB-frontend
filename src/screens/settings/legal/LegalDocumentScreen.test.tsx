import {render,screen,fireEvent} from '@testing-library/react-native';
import {Linking} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {legalDocuments, legalLinkTarget, publicLegalUrl, SUPPORT_EMAIL, supportMailto} from '@/features/legal/legalDocuments';
import {SettingsScreen} from '../SettingsScreen';
import {HelpScreen} from '../help/HelpScreen';
import {WelcomeScreen} from '@/screens/onboarding/WelcomeScreen';
import {CreateAccountScreen} from '@/screens/onboarding/CreateAccountScreen';
import {LegalDocumentScreen} from './LegalDocumentScreen';
import {StartupScreen} from './StartupScreen';
import {AppError} from '@/lib/network/errors';

let mockAuthState:Record<string,unknown>={status:'signedOut'};
let mockProfileState:Record<string,unknown>={status:'loading'};
const mockRetry=jest.fn(),mockReload=jest.fn();
const mockNavigate=jest.fn(),mockBack=jest.fn(),mockToast=jest.fn(),mockSignUp=jest.fn(),mockCanGoBack=jest.fn(()=>true);
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate,goBack:mockBack,canGoBack:mockCanGoBack,getState:()=>({routeNames:['Welcome','LegalDocument']})})}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>mockToast}));
jest.mock('@/features/auth/useAuth',()=>({useAuth:()=>({state:mockAuthState,retryInitialise:mockRetry,signOut:jest.fn(),signUp:mockSignUp})}));
jest.mock('@/features/profile/useProfile',()=>({useLoadedProfile:()=>null,useProfile:()=>({state:mockProfileState,reload:mockReload,ecfState:{status:'idle'}})}));
jest.mock('@/features/club/WorkspaceProvider',()=>({useWorkspace:()=>({mode:'user'})}));
jest.mock('@/features/club/components/ModeSwitcher',()=>({ModeSwitcher:()=>null}));
const show=(element:React.ReactNode)=>render(<SafeAreaProvider initialMetrics={{frame:{x:0,y:0,width:320,height:640},insets:{top:20,left:0,right:0,bottom:10}}}><ThemeProvider>{element}</ThemeProvider></SafeAreaProvider>);
const docScreen=(documentId:'privacy'|'terms'|'children'|'deletion'|'support',anchor?:string)=><LegalDocumentScreen navigation={{} as never} route={{key:'legal',name:'LegalDocument',params:{documentId,...(anchor?{anchor}:{})}}}/>;
beforeEach(()=>{jest.clearAllMocks();mockCanGoBack.mockReturnValue(true);mockAuthState={status:'signedOut'};mockProfileState={status:'loading'};});
afterEach(()=>jest.restoreAllMocks());

test('Settings keeps the replacement legal documents together under About & Support',async()=>{
 const settings=await show(<SettingsScreen/>);
 expect(screen.queryByText('Privacy Policy')).toBeNull();expect(screen.queryByText('Terms of Use')).toBeNull();expect(screen.queryByText('Junior Privacy Guide')).toBeNull();
 await fireEvent.press(screen.getByText('About & Support'));expect(mockNavigate).toHaveBeenCalledWith('Help');await settings.unmount();
 await show(<HelpScreen/>);expect(screen.getByText('Legal information')).toBeTruthy();
 expect(screen.getAllByText('Privacy Policy')).toHaveLength(1);expect(screen.getAllByText('Terms of Use')).toHaveLength(1);expect(screen.getAllByText('Junior Privacy Guide')).toHaveLength(1);
 expect(screen.queryByText('Terms of Service')).toBeNull();expect(screen.queryByText('Privacy for younger players')).toBeNull();expect(screen.queryByText('Account deletion help')).toBeNull();
 for(const [label,id] of [['Privacy Policy','privacy'],['Terms of Use','terms'],['Junior Privacy Guide','children']]){
  await fireEvent.press(screen.getByText(label));expect(mockNavigate).toHaveBeenLastCalledWith('LegalDocument',{documentId:id});
 }
});
test('documents are offered before credentials or profile completion, without adding an acceptance flow',async()=>{
 const tree=await show(<WelcomeScreen/>);
 await fireEvent.press(screen.getByRole('button',{name:'Privacy Policy'}));expect(mockNavigate).toHaveBeenLastCalledWith('LegalDocument',{documentId:'privacy'});
 await fireEvent.press(screen.getByRole('button',{name:'Terms of Use'}));expect(mockNavigate).toHaveBeenLastCalledWith('LegalDocument',{documentId:'terms'});
 await tree.unmount();await show(<CreateAccountScreen/>);
 await fireEvent.press(screen.getByRole('button',{name:'Privacy Policy'}));expect(mockSignUp).not.toHaveBeenCalled();
 expect(screen.queryByText('Legal information is in draft and awaits approval.')).toBeNull();
 await fireEvent.press(screen.getByRole('button',{name:'Junior Privacy Guide'}));expect(mockNavigate).toHaveBeenLastCalledWith('LegalDocument',{documentId:'children'});
 expect(screen.queryByRole('checkbox')).toBeNull();
});
test('the replacement policy is complete, dated and readable without draft notices',async()=>{
 await show(docScreen('privacy'));
 expect(screen.getByRole('header',{name:'OTB PRIVACY POLICY'})).toBeTruthy();
 expect(screen.getByText(legalDocuments.find(doc=>doc.id==='privacy')!.metadata)).toBeTruthy();
 expect(screen.queryByText('Draft — not approved or in force')).toBeNull();
 expect(screen.getByRole('header',{name:'5. Younger Players'})).toBeTruthy();
 const text=screen.getByText(/OTB Life \("OTB"\) is a free chess app/);
 expect(text.props.selectable).toBe(true);expect(text.props.allowFontScaling).not.toBe(false);expect(text.props.numberOfLines).toBeUndefined();
 expect(screen.getByTestId('legal-document-scroll')).toBeTruthy();
});
test('internal document links use native navigation and anchors, with back available signed out',async()=>{
 await show(docScreen('privacy'));
 await fireEvent.press(screen.getAllByRole('link',{name:'Junior Privacy Guide'})[0]);expect(mockNavigate).toHaveBeenCalledWith('LegalDocument',{documentId:'children'});
 await fireEvent.press(screen.getByRole('button',{name:'Back'}));expect(mockBack).toHaveBeenCalled();
 expect(legalLinkTarget('/privacy#12-contact')).toEqual({documentId:'privacy',anchor:'12-contact'});
 expect(legalLinkTarget('https://ico.org.uk/')).toBeUndefined();
});
test('a cold signed-out document returns to Welcome rather than a protected route',async()=>{
 mockCanGoBack.mockReturnValue(false);await show(docScreen('terms'));
 await fireEvent.press(screen.getByRole('button',{name:'Back'}));expect(mockNavigate).toHaveBeenCalledWith('Welcome');
});
test('email and regulator links use the configured destinations and fail gracefully',async()=>{
 const open=jest.spyOn(Linking,'openURL').mockResolvedValue(undefined);
 await show(docScreen('privacy'));
 await fireEvent.press(screen.getByRole('button',{name:`Email ${SUPPORT_EMAIL}`}));expect(open).toHaveBeenCalledWith(supportMailto());
 open.mockRejectedValueOnce(new Error('browser unavailable'));
 await fireEvent.press(screen.getByRole('link',{name:'https://ico.org.uk'}));
 expect(open).toHaveBeenLastCalledWith('https://ico.org.uk');expect(mockToast).toHaveBeenCalledWith("Couldn't open this link. Please try again.");
 open.mockRejectedValueOnce(new Error('mail unavailable'));await fireEvent.press(screen.getByRole('button',{name:`Email ${SUPPORT_EMAIL}`}));
 expect(mockToast).toHaveBeenLastCalledWith(`Couldn't open your email app. Contact ${SUPPORT_EMAIL}.`);
});
test('About & Support keeps contact and junior information without account deletion help',async()=>{
 const open=jest.spyOn(Linking,'openURL').mockResolvedValue(undefined);await show(<HelpScreen/>);
 await fireEvent.press(screen.getByText('Contact support'));expect(open).toHaveBeenCalledWith(supportMailto('OTB support'));
 expect(screen.queryByText('Account deletion help')).toBeNull();
 await fireEvent.press(screen.getByText('Junior Privacy Guide'));expect(mockNavigate).toHaveBeenCalledWith('LegalDocument',{documentId:'children'});
});
test('an unapproved production document exposes no unfinished policy or invented public URL',async()=>{
 jest.replaceProperty(globalThis as typeof globalThis & {__DEV__: boolean},'__DEV__',false);
 await show(docScreen('support'));
 expect(screen.queryByText(/OWNER ACTION REQUIRED/)).toBeNull();
 expect(screen.queryByRole('header',{name:'Who operates OTB'})).toBeNull();
 expect(screen.getByText(/These legal documents have not yet been published/)).toBeTruthy();
 expect(publicLegalUrl('privacy')).toBeUndefined();expect(publicLegalUrl('deletion')).toBeUndefined();
 expect(screen.getByRole('button',{name:`Email ${SUPPORT_EMAIL}`})).toBeTruthy();
});

test('locally bundled documents remain reachable during session loading and profile connection failures',async()=>{
 mockAuthState={status:'initialising'};
 const tree=await show(<StartupScreen/>);
 await fireEvent.press(screen.getByRole('button',{name:'Privacy Policy'}));expect(mockNavigate).toHaveBeenLastCalledWith('LegalDocument',{documentId:'privacy'});
 await tree.unmount();
 mockAuthState={status:'signedIn',user:{id:'synthetic'}};mockProfileState={status:'error',message:'Profile temporarily unavailable',error:new AppError('server')};
 await show(<StartupScreen/>);
 await fireEvent.press(screen.getByRole('button',{name:'Terms of Use'}));expect(mockNavigate).toHaveBeenLastCalledWith('LegalDocument',{documentId:'terms'});
 await fireEvent.press(screen.getByRole('button',{name:'Retry'}));expect(mockReload).toHaveBeenCalled();
});

test.each(['privacy','terms','children'] as const)('approved %s remains readable in production without unrelated draft/hosting readiness',async id=>{
 jest.replaceProperty(globalThis as typeof globalThis & {__DEV__: boolean},'__DEV__',false);
 await show(docScreen(id));expect(screen.getByText('Last updated: 12 November 2026')).toBeTruthy();
 expect(screen.queryByText('Draft — not approved or in force')).toBeNull();expect(screen.queryByText(/OWNER ACTION REQUIRED/)).toBeNull();
 expect(screen.queryByText(/These legal documents have not yet been published/)).toBeNull();
});
test('the junior guide keeps its introduction and a working link back to the main policy',async()=>{
 await show(docScreen('children'));expect(screen.getByRole('header',{name:'Your Privacy on OTB'})).toBeTruthy();
 await fireEvent.press(screen.getByRole('link',{name:'Privacy Policy'}));expect(mockNavigate).toHaveBeenCalledWith('LegalDocument',{documentId:'privacy'});
});
