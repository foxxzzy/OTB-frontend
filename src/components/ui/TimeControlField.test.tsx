import {Children,isValidElement,type ReactNode} from 'react';
import {TimeControlField} from './TimeControlField';
let mockStates:unknown[]=[];let mockIndex=0;
jest.mock('@/styles',()=>({...jest.requireActual('@/styles'),useTheme:()=>({colors:{hairline:'grey'}})}));
jest.mock('react',()=>({...jest.requireActual('react'),useState:(initial:unknown)=>{const i=mockIndex++;if(!(i in mockStates))mockStates[i]=initial;return [mockStates[i],(value:unknown)=>{mockStates[i]=value;}];}}));
type Props={children?:ReactNode;label?:string;onPress?:()=>void;onChangeText?:(value:string)=>void};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...props(child.props.children)]:[]);}
beforeEach(()=>{mockStates=[];mockIndex=0;});
test('common clocks select immediately; custom clock entry uses numeric minutes and bonus fields',()=>{
  const onChange=jest.fn();const render=()=>{mockIndex=0;return props(TimeControlField({value:null,onChange}));};
  const nodes=render();nodes.find(p=>p.label==='15 + 10')!.onPress!();expect(onChange).toHaveBeenLastCalledWith('15+10');
  nodes.find(p=>p.label==='Custom time control')!.onPress!();let custom=render();
  custom.find(p=>p.label==='Minutes')!.onChangeText!('75');custom.find(p=>p.label==='Bonus seconds')!.onChangeText!('10');
  custom=render();custom.find(p=>p.label==='Use this time control')!.onPress!();expect(onChange).toHaveBeenLastCalledWith('75+10');
});
