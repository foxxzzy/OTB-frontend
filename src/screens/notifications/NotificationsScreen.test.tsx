import {Pressable} from 'react-native';
import {NotificationsScreen} from './NotificationsScreen';
import {useFocusedData} from '@/hooks/useFocusedData';
import {useNotifications} from '@/features/notifications/NotificationsProvider';
import {markNotificationRead,markAllNotificationsRead} from '@/features/notifications/notificationRepository';
import {darkColors,lightColors} from '@/styles/colors';
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/notifications/NotificationsProvider',()=>({useNotifications:jest.fn()}));
jest.mock('@/features/notifications/notificationRepository',()=>({listNotifications:jest.fn(),markNotificationRead:jest.fn(),markAllNotificationsRead:jest.fn()}));
jest.mock('@/components/layout/Screen',()=>({Screen:'Screen'}));jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:'Header'}));
jest.mock('@/components/ui/Text',()=>({Text:'Text'}));jest.mock('@/components/ui/Button',()=>({Button:'Button'}));jest.mock('@/components/ui/EmptyState',()=>({EmptyState:'Empty'}));jest.mock('@/components/ui/LoadingState',()=>({LoadingState:'Skeleton'}));jest.mock('@/components/ui/RequestFeedback',()=>({ErrorState:'ErrorState'}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));
let mockColors=darkColors;jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:mockColors})}));
const {create,act}=jest.requireActual('react-test-renderer');let tree:ReturnType<typeof create>;const open=jest.fn(),reload=jest.fn(async()=>{});
const item={id:'one',title:'Availability requested',body:'Are you available?',created_at:'2030-04-01T18:30:00Z',read_at:null,needs_action:false,action:'availability'};
function ready(){jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',updatedAt:1,data:{notifications:[item,{...item,id:'two',read_at:'2030-04-01T19:00:00Z',needs_action:true}],unread_count:1,action_count:1,as_of:'2030-04-01T19:30:00Z'}},reload} as never);}
beforeEach(()=>{jest.clearAllMocks();jest.spyOn(console,'error').mockImplementation(()=>{});jest.mocked(useNotifications).mockReturnValue({revision:0,open,counts:jest.fn(),changed:jest.fn()} as never);});
afterEach(async()=>{await act(()=>tree?.unmount());jest.restoreAllMocks();});
test.each([darkColors,lightColors])('read and needs-action states are independent and use theme surfaces',async colors=>{
 mockColors=colors;ready();await act(()=>{tree=create(<NotificationsScreen/>);});
 expect(tree.root.findAllByType('Text').map((node:{props:{children:unknown}})=>Array.isArray(node.props.children)?node.props.children.join(''):node.props.children).join(' ')).toContain('1 unread · 1 need action');expect(tree.root.findAllByType('Text').some((node:{props:{children:unknown}})=>node.props.children==='Response needed')).toBe(true);expect(tree.root.findAll((node:{props:{style?:{backgroundColor?:string}}})=>node.props.style?.backgroundColor===colors.surface).length).toBeGreaterThan(0);
 await act(async()=>tree.root.findByProps({label:'Mark read'}).props.onPress());expect(markNotificationRead).toHaveBeenCalledWith('one');
 const row=tree.root.findAll((node:{props:{onPress?:unknown;accessibilityLabel?:string}})=>typeof node.props.onPress==='function'&&!!node.props.accessibilityLabel?.startsWith('Unread.'))[0];
 row.props.onPress();expect(open).toHaveBeenCalledWith('one');
});
test('mark all uses the displayed page boundary and rapid taps cannot duplicate writes',async()=>{
 ready();let resolve!:(value:void)=>void;jest.mocked(markAllNotificationsRead).mockReturnValue(new Promise(r=>{resolve=r;}));
 await act(()=>{tree=create(<NotificationsScreen/>);});const mark=tree.root.findByProps({label:'Mark all as read'});let first!:Promise<void>;
 await act(()=>{first=mark.props.onPress();mark.props.onPress();});expect(markAllNotificationsRead).toHaveBeenCalledTimes(1);expect(markAllNotificationsRead).toHaveBeenCalledWith('2030-04-01T19:30:00Z');
 await act(async()=>{resolve();await first;});
});
test.each(['loading','error'])('%s cannot masquerade as an empty inbox',async status=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status,message:'Unavailable'},reload} as never);await act(()=>{tree=create(<NotificationsScreen/>);});
 expect(tree.root.findAllByType('Empty')).toHaveLength(0);expect(tree.root.findAllByType(status==='loading'?'Skeleton':'ErrorState')).toHaveLength(1);
});
