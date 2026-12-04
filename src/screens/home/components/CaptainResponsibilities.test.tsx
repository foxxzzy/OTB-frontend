import {Children,isValidElement,type ReactNode} from 'react';
import {CaptainResponsibilities} from './CaptainResponsibilities';
import {useFocusedData} from '@/hooks/useFocusedData';
const mockNavigate=jest.fn();
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate})}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:jest.requireActual('@/styles/colors').lightColors})}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/club/fixtureRepository',()=>({listCaptainResponsibilities:jest.fn()}));
type Props={children?:ReactNode;onPress?:()=>void};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
function text(node:ReactNode):string{return Children.toArray(node).map(c=>typeof c==='string'||typeof c==='number'?String(c):isValidElement<Props>(c)?text(c.props.children):'').join(' ');}
test('captain entry remains a Personal navigation action and excludes cancelled matches from its attention count',()=>{
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{teams:[{id:'team',name:'Kingston A'}],fixtures:[
    {id:'one',status:'scheduled',starts_at:'2030-11-09T19:30:00Z',readiness:{state:'incomplete'}},
    {status:'cancelled',starts_at:'2030-11-10T19:30:00Z',readiness:{state:'incomplete'}},
    {id:'two',status:'scheduled',starts_at:'2030-11-11T19:30:00Z',readiness:{state:'complete'}},
  ]}},reload:jest.fn()} as never);
  const view=CaptainResponsibilities();expect(text(view)).toContain('1 fixture needs attention');
  props(view).find(p=>p.onPress)!.onPress!();expect(mockNavigate).toHaveBeenCalledWith('Captain');
});
test('ordinary users and revoked captains have no extra Home entry',()=>{
  jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{teams:[],fixtures:[]}},reload:jest.fn()} as never);
  expect(CaptainResponsibilities()).toBeNull();
});
test('captains with no upcoming fixtures retain a compact entry to their teams',()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{teams:[{id:'team',name:'Kingston A'}],fixtures:[]}},reload:jest.fn()} as never);
 const view=CaptainResponsibilities();expect(text(view)).toContain('No upcoming fixtures');
 props(view).find(p=>p.onPress)!.onPress!();expect(mockNavigate).toHaveBeenCalledWith('Captain');
});
jest.mock('@/hooks/useCurrentTime',()=>({useCurrentTime:()=>Date.now()}));
