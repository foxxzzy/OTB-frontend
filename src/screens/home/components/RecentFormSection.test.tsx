import {Children,isValidElement,type ReactNode} from 'react';
import {RecentFormSection} from './RecentFormSection';
import {useFocusedData} from '@/hooks/useFocusedData';
const mockNavigate=jest.fn();
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate})}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/ecf/archiveRepository',()=>({getEcfResults:jest.fn()}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:jest.requireActual('@/styles/colors').darkColors})}));
function props(node:ReactNode):Array<{label?:string;onPress?:()=>void;onRetry?:()=>void;children?:ReactNode}>{return Children.toArray(node).flatMap(c=>isValidElement<{children?:ReactNode;label?:string;onPress?:()=>void;onRetry?:()=>void}>(c)?[c.props,...props(c.props.children)]:[]);}
test('Home ECF results render independently of the personal games library',()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{linked:true,results:[{id:'latest',domain:'S',played_on:'2030-11-01',colour:'white',result:'1-0'}]}},reload:jest.fn()} as never);
 const form=JSON.stringify(RecentFormSection({home:true}));expect(form).toContain('ECF recent form');expect(form).toContain('Oldest to newest results: win');expect(form).not.toContain('No games yet this month');
});
test('unlinked Home offers only a compact ECF link with existing navigation',()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{linked:false,results:[]}},reload:jest.fn()} as never);
 const home=RecentFormSection({home:true})!;
 const link=Children.toArray(home.props.children).find(isValidElement)!;
 const button=(link.type as ()=>ReactNode)();props(button).find(p=>p.label==='Connect your ECF account')!.onPress!();
 expect(mockNavigate).toHaveBeenCalledWith('ChessIdentitySettings');
});
test('successfully loaded empty form is hidden on Home',()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{linked:true,results:[]}},reload:jest.fn()} as never);
 expect(RecentFormSection({home:true})).toBeNull();
});
test.each([{status:'loading'},{status:'error',message:'ECF offline'}])('Home ECF $status is distinguishable from empty',state=>{
 const reload=jest.fn();jest.mocked(useFocusedData).mockReturnValue({state,reload} as never);
 const section=RecentFormSection({home:true});expect(section).not.toBeNull();
 if(state.status==='error'){props(section).find(p=>p.onRetry!==undefined)!.onRetry!();expect(reload).toHaveBeenCalled();}
 else expect(JSON.stringify(section)).toContain('Loading ECF recent form');
});
