import {Children,isValidElement,type ReactNode} from 'react';
import {GameFormFields} from './GameFormFields';
import {emptyGameForm} from './gameForm';
jest.mock('react',()=>({...jest.requireActual('react'),useState:()=>[false,jest.fn()]}));
jest.mock('@/components/ui/DateField',()=>({DateField:'DateField'}));
jest.mock('./OpponentField',()=>({OpponentField:'OpponentField'}));
jest.mock('./OpponentPickerSheet',()=>({OpponentPickerSheet:'OpponentPickerSheet'}));
type Props={children?:ReactNode;label?:string;allowPast?:boolean;maximum?:string};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(c=>isValidElement<Props>(c)?[c.props,...props(c.props.children)]:[]);}
test('private game recording keeps historic dates and has no sharing fields or club dependency',()=>{
 const nodes=props(GameFormFields({values:emptyGameForm('2026-10-30'),onChange:jest.fn()}));
 const date=nodes.find(p=>p.label==='Date');expect(date?.allowPast).toBe(true);expect(date?.maximum).toBeTruthy();
 expect(nodes.map(p=>p.label)).toContain('Opponent');expect(JSON.stringify(nodes)).not.toMatch(/Who can see|Share with clubs|Only me/);
});
