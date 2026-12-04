
import {Keyboard,Platform} from 'react-native';
import {Screen} from './Screen';
import {useKeyboardHeight} from '@/hooks/useKeyboardHeight';
jest.mock('@/hooks/useKeyboardHeight',()=>({useKeyboardHeight:jest.fn()}));
jest.mock('@/components/ui/RequestFeedback',()=>({RequestBoundary:({children}:{children:unknown})=>children,ScreenRequests:()=>null}));
jest.mock('@/components/ui/Button',()=>({Button:'Button'}));
jest.mock('@/styles',()=>({layout:{screenGutter:20},makeStyles:()=>()=>({})}));
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:0,bottom:0})}));
const {create,act}=jest.requireActual('react-test-renderer');
let tree:ReturnType<typeof create>;
beforeEach(()=>jest.spyOn(console,'error').mockImplementation(()=>{}));
afterEach(async()=>{await act(()=>tree?.unmount());jest.restoreAllMocks();});
test('scrolling forms adjust the iOS keyboard inset and allow dragging the keyboard away',async()=>{
  Object.defineProperty(Platform,'OS',{value:'ios'});jest.mocked(useKeyboardHeight).mockReturnValue(300);
  await act(()=>{tree=create(<Screen>{null}</Screen>);});
  expect(tree.root.findAll((n:{props:Record<string,unknown>})=>n.props.automaticallyAdjustKeyboardInsets===true)[0].props).toMatchObject({keyboardDismissMode:'interactive'});
});
test('Android screens expose a visible keyboard-dismiss action without submitting or leaving the form',async()=>{
  Object.defineProperty(Platform,'OS',{value:'android'});jest.mocked(useKeyboardHeight).mockReturnValue(300);
  const dismiss=jest.spyOn(Keyboard,'dismiss').mockImplementation(()=>{});
  await act(()=>{tree=create(<Screen>{null}</Screen>);});
  tree.root.findByProps({label:'Hide keyboard'}).props.onPress();
  expect(dismiss).toHaveBeenCalledTimes(1);dismiss.mockRestore();
  jest.mocked(useKeyboardHeight).mockReturnValue(0);
  await act(()=>tree.update(<Screen>{null}</Screen>));
  expect(tree.root.findAllByProps({label:'Hide keyboard'})).toHaveLength(0);
});
