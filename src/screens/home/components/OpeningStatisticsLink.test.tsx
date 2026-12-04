import {Children,isValidElement,type ReactNode} from 'react';
import {OpeningStatisticsLink} from './OpeningStatisticsLink';
const mockNavigate=jest.fn();
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate})}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:jest.requireActual('@/styles/colors').lightColors})}));
type Props={children?:ReactNode;onPress?:()=>void;action?:{label:string;onPress:()=>void}};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
test('opening previews show real game counts and score percentages including half a point for draws',()=>{
 const view=OpeningStatisticsLink({records:[{name:'English Opening',side:'white',wins:1,draws:1,losses:0},{name:'Pirc Defence',side:'black',wins:0,draws:1,losses:1},{name:'Other',side:'white',wins:0,draws:0,losses:1}]});
 expect(JSON.stringify(view)).toContain('English Opening');expect(JSON.stringify(view)).toContain('75');expect(JSON.stringify(view)).toContain('25');expect(JSON.stringify(view)).not.toContain('Other');
 props(view).find(p=>p.action?.label==='View all')!.action!.onPress();expect(mockNavigate).toHaveBeenCalledWith('Openings');
 expect(OpeningStatisticsLink({records:[]})).toBeNull();
});
