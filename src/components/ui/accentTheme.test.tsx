import {BottomTabBar} from '@/components/layout/BottomTabBar';
import {SideRail} from '@/components/layout/SideRail';
import {HomeIcon,GamesIcon} from './icons';
import {Children,isValidElement,type ReactNode} from 'react';
import {Platform,StyleSheet} from 'react-native';
import {Button} from './Button';
import {Chip} from './Chip';
import {SwitchRow} from './SwitchRow';
import {SegmentedControl} from './SegmentedControl';
import {darkTheme,lightTheme} from '@/styles/theme';
jest.mock('react-native-safe-area-context',()=>({useSafeAreaInsets:()=>({top:0,bottom:0,left:0,right:0})}));
let mockDark=true;
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>mockDark?jest.requireActual('@/styles/theme').darkTheme:jest.requireActual('@/styles/theme').lightTheme,
 makeStyles:(factory:(theme:unknown)=>unknown)=>()=>factory(mockDark?jest.requireActual('@/styles/theme').darkTheme:jest.requireActual('@/styles/theme').lightTheme)}));
type Props={children?:ReactNode;color?:string;accessibilityRole?:string;accessibilityState?:{selected?:boolean};style?:unknown;thumbColor?:string;trackColor?:{true:string};activeThumbColor?:string;disabled?:boolean;onPress?:()=>void};
function nodes(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...nodes(child.props.children)]:[]);}
test.each([true,false])('primary buttons, selected chips/tabs and active switches share the current theme (dark=%s)',dark=>{
 mockDark=dark;const {colors}=dark?darkTheme:lightTheme;
 const button=Button({label:'Add a game',onPress:jest.fn()});
 expect(StyleSheet.flatten(button.props.style({pressed:false})).backgroundColor).toBe(colors.accent);
 expect(StyleSheet.flatten(button.props.style({pressed:true})).backgroundColor).toBe(colors.accentPressed);
 expect(nodes(button).some(p=>p.color===colors.onAccent)).toBe(true);
 const chip=Chip({label:'Rapid',selected:true,onPress:jest.fn()});
 expect(StyleSheet.flatten(chip.props.style({pressed:false})).backgroundColor).toBe(colors.copperTint);
 expect(nodes(chip).some(p=>p.color===colors.copper)).toBe(true);
 const tabs=SegmentedControl({value:'all',options:[{value:'all',label:'All'}],emphasis:'accent',onChange:jest.fn()});
 expect(nodes(tabs).some(p=>p.color===colors.copper)).toBe(true);
 const nativeSwitch=nodes(SwitchRow({label:'Share games',value:true,onValueChange:jest.fn()})).find(p=>p.trackColor)!;
 expect(nativeSwitch.trackColor?.true).toBe(colors.copper);expect(nativeSwitch.thumbColor).toBe(colors.onCopper);
 const disabled=Button({label:'Saving…',onPress:jest.fn(),disabled:true});
 expect(disabled.props.disabled).toBe(true);expect(StyleSheet.flatten(disabled.props.style({pressed:false})).opacity).toBe(0.5);
});
test('web switches use the same contrasting active thumb instead of the browser default',()=>{
 jest.replaceProperty(Platform,'OS','web');mockDark=true;
 expect(nodes(SwitchRow({label:'Notifications',value:true,onValueChange:jest.fn()})).find(p=>p.trackColor)?.activeThumbColor).toBe(darkTheme.colors.onCopper);
 jest.restoreAllMocks();
});

test.each([true,false])('personal and management tab bars and the side rail use copper for the selected icon AND label (dark=%s)',dark=>{
 mockDark=dark;const {colors}=dark?darkTheme:lightTheme;const select=jest.fn();
 const items=[{key:'Home',label:'Home',Icon:HomeIcon},{key:'Games',label:'Games',Icon:GamesIcon}];
 for(const tree of [BottomTabBar({items,activeKey:'Home',onSelect:select}),SideRail({items,activeKey:'Home',onSelect:select,onScan:jest.fn()})]){
  const props=nodes(tree);expect(props.filter(p=>p.color===colors.tabActive)).toHaveLength(2);
  expect(props.filter(p=>p.color===colors.tabInactive)).toHaveLength(2);
  props.find(p=>p.accessibilityState?.selected===false)!.onPress!();expect(select).toHaveBeenCalledWith('Games');
 }
});
