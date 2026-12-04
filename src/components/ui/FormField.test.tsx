import {Keyboard} from 'react-native';
import {FormField,FormScrollView,type FormFieldHandle} from './FormField';
let mockReveal:unknown=null;
let mockRefs:Array<{current:unknown}>=[];
jest.mock('react',()=>({...jest.requireActual('react'),useContext:()=>mockReveal,useRef:(initial:unknown)=>mockRefs.shift() ?? {current:initial},
  useImperativeHandle:(ref:{current:unknown}|null,create:()=>unknown)=>{if(ref)ref.current=create();}}));
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:{loss:'red'}})}));
test('invalid fields scroll relative to the current viewport and focus text without dismissing the keyboard',()=>{
  const scrollTo=jest.fn(),focus=jest.fn();
  mockRefs=[{current:{measureInWindow:(callback:(x:number,y:number)=>void)=>callback(0,80),scrollTo}},{current:0}];
  const scroll=FormScrollView({children:null});
  scroll.props.onScroll({nativeEvent:{contentOffset:{y:240}}});
  mockReveal=scroll.props.children.props.value;
  const anchor={measureInWindow:(callback:(x:number,y:number)=>void)=>callback(0,-100)};
  mockRefs=[{current:anchor}];const handle:{current:FormFieldHandle|null}={current:null};
  const dismiss=jest.spyOn(Keyboard,'dismiss').mockImplementation(()=>{});
  FormField({children:null,label:'Name',error:'Enter a name.',fieldRef:handle,focus});
  handle.current!.reveal();
  expect(scrollTo).toHaveBeenCalledWith({y:48,animated:true});expect(focus).toHaveBeenCalledTimes(1);expect(dismiss).not.toHaveBeenCalled();
  dismiss.mockRestore();
});
test('an invalid non-text section hides the keyboard and uses its own sheet scroll context',()=>{
  const reveal=jest.fn();mockReveal=reveal;const anchor={};mockRefs=[{current:anchor}];
  const handle:{current:FormFieldHandle|null}={current:null};
  FormField({children:null,label:'Sharing',error:'Choose a club.',fieldRef:handle});handle.current!.reveal();
  expect(reveal).toHaveBeenCalledWith(anchor,undefined);
});
