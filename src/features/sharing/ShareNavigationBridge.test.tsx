import {render,act} from '@testing-library/react-native';
import {ShareNavigationBridge} from './ShareNavigationBridge';
import {receiveShareLink,clearShareLink} from './shareLinks';
import {useAuth} from '@/features/auth/useAuth';
jest.mock('@/features/auth/useAuth',()=>({useAuth:jest.fn()}));
jest.mock('expo-linking',()=>({createURL:()=> 'otb://',getInitialURL:async()=>null}));
const id='11111111-1111-4111-8111-111111111111';
test('a share deep link waits for login and profile completion, then opens only the ordinary share route',async()=>{
 const navigate=jest.fn();let routes=['SignIn'];const navigation={isReady:()=>true,getRootState:()=>({routeNames:routes}),getCurrentRoute:()=>({name:'SignIn'}),navigate} as never;
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedOut'}} as never);const tree=await render(<ShareNavigationBridge navigation={navigation} ready epoch={0}/>);
 await act(()=>receiveShareLink('otb://shares/'+id));expect(navigate).toHaveBeenLastCalledWith('SignIn');navigate.mockClear();
 jest.mocked(useAuth).mockReturnValue({state:{status:'signedIn',user:{id:'account'}}} as never);routes=['ProfileSetup'];await tree.rerender(<ShareNavigationBridge navigation={navigation} ready epoch={1}/>);expect(navigate).not.toHaveBeenCalled();
 routes=['SharedGame','MainTabs'];await tree.rerender(<ShareNavigationBridge navigation={navigation} ready epoch={2}/>);expect(navigate).toHaveBeenCalledWith('SharedGame',{shareId:id});await tree.unmount();clearShareLink(id);
});
