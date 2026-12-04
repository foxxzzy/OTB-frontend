import {Children,isValidElement,type ReactNode} from 'react';
import {Keyboard,Platform} from 'react-native';
import {TextField} from './TextField';
jest.mock('react',()=>({...jest.requireActual('react'),useId:()=> 'field-keyboard-control',useRef:(v:unknown)=>({current:v})}));
jest.mock('@/styles',()=>({fontFamily:{},makeStyles:()=>()=>({}),useTheme:()=>({colors:{surface:'surface',hairline:'border'}})}));
type Props={children?:ReactNode;label?:string;nativeID?:string;inputAccessoryViewID?:string;returnKeyType?:string;onSubmitEditing?:()=>void;onPress?:()=>void};
function props(n:ReactNode):Props[]{return Children.toArray(n).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
test('iOS fields provide a linked Hide keyboard control for numeric and multiline keyboards',()=>{
  Object.defineProperty(Platform,'OS',{value:'ios'});
  const dismiss=jest.spyOn(Keyboard,'dismiss').mockImplementation(()=>{});
  for(const input of [{keyboardType:'number-pad' as const},{multiline:true}]){
    const entries=props(TextField(input));
    expect(entries.some(p=>p.inputAccessoryViewID==='field-keyboard-control')).toBe(true);
    expect(entries.some(p=>p.nativeID==='field-keyboard-control')).toBe(true);
    entries.find(p=>p.label==='Hide keyboard')!.onPress!();
  }
  expect(dismiss).toHaveBeenCalledTimes(2);dismiss.mockRestore();
});
test('existing Next/submit actions and caller-provided keyboard accessories remain intact',()=>{
  const next=jest.fn();
  const entries=props(TextField({returnKeyType:'next',onSubmitEditing:next,inputAccessoryViewID:'custom'}));
  const input=entries.find(p=>p.returnKeyType==='next')!;
  expect(input.inputAccessoryViewID).toBe('custom');expect(input.onSubmitEditing).toBe(next);
  expect(entries.some(p=>p.nativeID==='field-keyboard-control')).toBe(false);
});
