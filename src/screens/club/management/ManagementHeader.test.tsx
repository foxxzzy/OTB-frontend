import {Children,isValidElement,type ReactNode} from 'react';
import {ManagementHeader} from './ManagementHeader';

const mockSwitch=jest.fn(),mockSelect=jest.fn();
const mockNavigate=jest.fn();
let mockPicking=false;
jest.mock('react',()=>({...jest.requireActual('react'),useState:()=>[mockPicking,jest.fn()]}));
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:44,bottom:34,left:0,right:0})}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate})}));
jest.mock('@/features/club/WorkspaceProvider',()=>({useWorkspace:()=>({switchMode:mockSwitch,selectClub:mockSelect})}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:{}})}));
jest.mock('../components/ClubDialogs',()=>({ClubPicker:'ClubPicker'}));
jest.mock('./ClubManagementContext',()=>({useManagedClub:()=>({club:{id:'club',name:'Actual Club',ecf_code:'CODE'},choices:[{id:'club'},{id:'other'}]})}));
type Props={children?:ReactNode;label?:string;onPress?:()=>void;onChoose?:(id:string)=>void;selected?:string};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
beforeEach(()=>{mockPicking=false;jest.clearAllMocks();});
test('Settings replaces the Personal shortcut and opens the existing mode settings',()=>{
  const nodes=props(ManagementHeader());
  expect(nodes.some(p=>p.label==='Switch to Personal')).toBe(false);
  nodes.find(p=>p.label==='Settings')!.onPress!();
  expect(mockNavigate).toHaveBeenCalledWith('Settings');
  expect(mockSwitch).not.toHaveBeenCalled();
});
test('the switcher selects an actual managed club',()=>{
  mockPicking=true;
  const picker=props(ManagementHeader()).find(p=>p.onChoose)!;
  expect(picker.selected).toBe('club');picker.onChoose!('other');
  expect(mockSelect).toHaveBeenCalledWith('other');
});
