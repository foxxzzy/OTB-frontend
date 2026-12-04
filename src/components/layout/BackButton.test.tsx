import {BackButton} from './BackButton';
const mockNavigate=jest.fn();let mockMode='club';
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({canGoBack:()=>false,navigate:mockNavigate})}));
jest.mock('@/features/club/WorkspaceProvider',()=>({useWorkspace:()=>({mode:mockMode})}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:{}})}));
test('management deep links fall back to the management Home instead of the unavailable personal stack',()=>{
  BackButton({}).props.onPress();expect(mockNavigate).toHaveBeenLastCalledWith('ClubWorkspace',{screen:'ManagementHome'});
});
test('personal navigation keeps its existing Home fallback',()=>{
  mockMode='user';BackButton({}).props.onPress();expect(mockNavigate).toHaveBeenLastCalledWith('MainTabs',{screen:'Home'});
});
