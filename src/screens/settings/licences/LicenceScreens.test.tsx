import {fireEvent, render, screen} from '@testing-library/react-native';
import {Linking} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import {licenceEntries, licenceTexts} from '@/features/licensing/catalogue';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {HelpScreen} from '../help/HelpScreen';
import {WelcomeScreen} from '@/screens/onboarding/WelcomeScreen';
import {LicenceDetailScreen, LicenceLibrariesScreen, OpenSourceLicencesScreen} from './LicenceScreens';

jest.mock('@/features/licensing/catalogue',()=>({...jest.requireActual('@/features/licensing/catalogue'),frontendSourceUrl:undefined,stockfishSourceUrl:undefined}));
const mockNavigate=jest.fn(), mockBack=jest.fn(), mockToast=jest.fn(), mockCanGoBack=jest.fn(()=>true);
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate,goBack:mockBack,canGoBack:mockCanGoBack,getState:()=>({routeNames:['Welcome','OpenSourceLicences']})})}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>mockToast}));
jest.mock('@/features/club/WorkspaceProvider',()=>({useWorkspace:()=>({mode:'user'})}));
const show=(element:React.ReactNode)=>render(<SafeAreaProvider initialMetrics={{frame:{x:0,y:0,width:320,height:640},insets:{top:20,left:0,right:0,bottom:10}}}><ThemeProvider>{element}</ThemeProvider></SafeAreaProvider>);
beforeEach(()=>{jest.clearAllMocks();mockCanGoBack.mockReturnValue(true);});
test('About opens the public frontend repository and reports browser failures',async()=>{
  const open=jest.spyOn(Linking,'openURL').mockResolvedValue(undefined);
  await show(<HelpScreen/>);
  await fireEvent.press(screen.getByText('Source code on GitHub'));
  expect(open).toHaveBeenCalledWith('https://github.com/foxxzzy/OTB-frontend');
  open.mockRejectedValueOnce(new Error('unavailable'));
  await fireEvent.press(screen.getByText('Source code on GitHub'));
  expect(mockToast).toHaveBeenCalledWith("Couldn't open this link. Please try again.");
  open.mockRestore();
});
test('About & Support and the signed-out welcome page both open the local licences route',async()=>{
  const tree=await show(<HelpScreen/>);
  await fireEvent.press(screen.getByText('Open Source & Licences'));
  expect(mockNavigate).toHaveBeenCalledWith('OpenSourceLicences');
  await tree.unmount();await show(<WelcomeScreen/>);
  await fireEvent.press(screen.getByRole('button',{name:'Open Source & Licences'}));
  expect(mockNavigate).toHaveBeenCalledTimes(2);
});
test('the main screen shows core components and no broken source buttons',async()=>{
  await show(<OpenSourceLicencesScreen/>);
  for(const name of ['Chessground','Stockfish','Lichess Chess Openings'])expect(screen.getByText(name)).toBeTruthy();
  expect(screen.getByText('Interactive chessboard · GPL-3.0-or-later')).toBeTruthy();
  expect(screen.getByText('Local chess analysis engine · 18 Lite · stockfish.js 18.0.8 · GPL-3.0')).toBeTruthy();
  expect(screen.getByText('Opening names and ECO classification data · CC0-1.0')).toBeTruthy();
  expect(screen.queryByRole('button',{name:/View Source Code/})).toBeNull();
  expect(screen.getByText('The release source link has not yet been configured.')).toBeTruthy();
  await fireEvent.press(screen.getAllByText('View Licence')[1]);
  expect(mockNavigate).toHaveBeenCalledWith('LicenceDetail',{componentId:'stockfish'});
  await fireEvent.press(screen.getByText('All software notices'));
  expect(mockNavigate).toHaveBeenCalledWith('LicenceLibraries');
});
test('external links use exact upstream destinations and report browser failures without blocking navigation',async()=>{
  const open=jest.spyOn(Linking,'openURL').mockResolvedValue(undefined);
  await show(<OpenSourceLicencesScreen/>);
  await fireEvent.press(screen.getAllByRole('button',{name:'View Project ↗, opens in browser'})[0]);
  expect(open).toHaveBeenCalledWith('https://github.com/lichess-org/chessground');
  open.mockRejectedValueOnce(new Error('unavailable'));
  await fireEvent.press(screen.getByRole('button',{name:'View Dataset ↗, opens in browser'}));
  expect(open).toHaveBeenLastCalledWith('https://github.com/lichess-org/chess-openings');
  expect(mockToast).toHaveBeenCalledWith("Couldn't open this link. Please try again.");
  open.mockRestore();
});
test('detail views render complete offline text in the existing scroll layout with selectable, scalable text',async()=>{
  await show(<LicenceDetailScreen route={{key:'test',name:'LicenceDetail',params:{componentId:'stockfish'}}} navigation={{} as never}/>);
  const entry=licenceEntries.find(item=>item.id==='stockfish')!;
  const full=screen.getByText(licenceTexts[entry.texts[0]],{exact:true});
  expect(full.props.selectable).toBe(true);
  expect(full.props.allowFontScaling).not.toBe(false);
  expect(full.props.numberOfLines).toBeUndefined();
  let scroll=full.parent;
  while(scroll && scroll.type !== 'RCTScrollView')scroll=scroll.parent;
  expect(scroll).not.toBeNull();
  await fireEvent.scroll(scroll!,{nativeEvent:{contentOffset:{y:1200}}});
  expect(screen.getByText(/Stockfish: Tord Romstad/)).toBeTruthy();
  expect(screen.queryByRole('button',{name:/View Corresponding Source/})).toBeNull();
  await fireEvent.press(screen.getByRole('button',{name:/Licences/}));
  expect(mockBack).toHaveBeenCalled();
});
test('the complete software list opens the correct notice, with a graceful invalid entry state',async()=>{
  const tree=await show(<LicenceLibrariesScreen/>);
  await fireEvent.press(screen.getByText('Cburnett chess pieces'));
  expect(mockNavigate).toHaveBeenCalledWith('LicenceDetail',{componentId:'cburnett'});
  await tree.unmount();
  await show(<LicenceDetailScreen route={{key:'test',name:'LicenceDetail',params:{componentId:'missing'}}} navigation={{} as never}/>);
  expect(screen.getByText("This licence entry isn't available.")).toBeTruthy();
});

test('a signed-out cold licence link returns to Welcome without trying a protected route',async()=>{
 mockCanGoBack.mockReturnValue(false);await show(<OpenSourceLicencesScreen/>);
 await fireEvent.press(screen.getByRole('button',{name:'Back'}));
 expect(mockNavigate).toHaveBeenCalledWith('Welcome');
});
