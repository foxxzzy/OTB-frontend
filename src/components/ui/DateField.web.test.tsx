import {Children,isValidElement,type ReactNode} from 'react';
import {DateField} from './DateField.web';
const mockSetError=jest.fn();
jest.mock('react',()=>({...jest.requireActual('react'),useId:()=> 'date',useState:()=>['',mockSetError],useRef:()=>({current:null})}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:{}})}));
type Props={children?:ReactNode;type?:string;min?:string;max?:string;onChange?:(event:{target:{value:string}})=>void;onFocus?:(event:{currentTarget:{min:string;max:string}})=>void};
function nodes(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...nodes(child.props.children)]:[]);}
beforeEach(()=>{jest.clearAllMocks();jest.useFakeTimers({now:new Date('2026-07-10T18:00:15Z')});});
afterEach(()=>jest.useRealTimers());
test('web datetime inputs expose UK bounds and reject manually typed past times',()=>{
 const onChange=jest.fn();const input=nodes(DateField({label:'Start',value:'',mode:'datetime',onChange})).find(p=>p.type==='datetime-local')!;
 expect(input.min).toBe('2026-07-10T19:01');
 input.onChange!({target:{value:'2026-07-10T19:00'}});expect(onChange).not.toHaveBeenCalled();expect(mockSetError).toHaveBeenCalledWith('Choose a future date and time.');
 input.onChange!({target:{value:'2026-07-10T20:00'}});expect(onChange).toHaveBeenCalledWith('2026-07-10T19:00:00.000Z');
});
test('web game dates allow history but enforce the last permitted game date',()=>{
 const onChange=jest.fn();const input=nodes(DateField({label:'Played on',value:'',allowPast:true,maximum:'2026-07-10',onChange})).find(p=>p.type==='date')!;
 expect(input.min).toBeUndefined();expect(input.max).toBe('2026-07-10');
 input.onChange!({target:{value:'2020-01-01'}});expect(onChange).toHaveBeenCalledWith('2020-01-01');
 onChange.mockClear();input.onChange!({target:{value:'2030-01-01'}});expect(onChange).not.toHaveBeenCalled();
});
test('web bounds refresh on focus after a UK midnight boundary',()=>{
 const input=nodes(DateField({label:'Date',value:'',onChange:jest.fn()})).find(p=>p.type==='date')!;
 jest.setSystemTime(new Date('2026-07-10T23:00:01Z'));
 const currentTarget={min:'',max:''};input.onFocus!({currentTarget});expect(currentTarget.min).toBe('2026-07-11');
});
