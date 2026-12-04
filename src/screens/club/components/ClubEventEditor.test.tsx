import {Children,isValidElement,useState,type ReactNode} from 'react';
import {ClubEventEditor} from './ClubEventEditor';
import type {ClubEventInput} from '@/features/club/clubApiTypes';
jest.mock('react',()=>({...jest.requireActual('react'),useEffect:jest.fn(),useRef:(initial:unknown)=>({current:initial}),
  useState:jest.fn((initial:unknown)=>[typeof initial==='function'?initial():initial,jest.fn()])}));
jest.mock('@/components/ui/DateField',()=>({DateField:'DateField'}));
type Props={children?:ReactNode;label?:string;onPress?:()=>Promise<void>};
function props(node:ReactNode):Props[]{return Children.toArray(node).flatMap(child=>isValidElement<Props>(child)?[child.props,...props(child.props.children)]:[]);}
test('saving an event includes the selected optional clock, rating authority and structured limits',async()=>{
  const event:ClubEventInput={name:'Club rapid',starts_at:'2030-11-05T19:30:00Z',ends_at:'2030-11-05T22:30:00Z',club_visibility:'members',time_control:'15+10',
    rating_status:'rated',rating_systems:['ECF'],sections:[{name:'Entry requirements',rules:[{system:'ECF',min:null,max:1800}]}]};
  const onSave=jest.fn();
  const nodes=props(ClubEventEditor({event,onSave,onCancel:jest.fn()}));
  await nodes.find(p=>p.label==='Save event')!.onPress!();
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({name:'Club rapid',time_control:'15+10',rating_status:'rated',rating_systems:['ECF'],sections:event.sections}));
});
test.each([false,true])('club and private events require an end time (personal=%s)',async personal=>{
 const onSave=jest.fn();
 const nodes=props(ClubEventEditor({personal,event:{name:'Evening chess',starts_at:'2030-11-05T19:30:00Z',club_visibility:'members'},onSave,onCancel:jest.fn()}));
 await nodes.find(p=>p.label==='Save event')!.onPress!();
 expect(onSave).not.toHaveBeenCalled();
 expect(nodes.find(p=>p.label==='End · UK time')).toEqual(expect.objectContaining({required:true}));
});

test('choosing a start defaults the end to one hour later while preserving a later end',()=>{
 jest.mocked(useState).mockClear();
 const nodes=props(ClubEventEditor({event:null,onSave:jest.fn(),onCancel:jest.fn()}));
 const start=nodes.find(p=>p.label==='Start · UK time') as unknown as {onChange:(value:string)=>void};
 start.onChange('2030-11-05T23:30:00Z');
 const setEnd=jest.mocked(useState).mock.results[7].value[1];
 const update=setEnd.mock.calls[0][0];
 expect(update('')).toBe('2030-11-06T00:30:00.000Z');
 expect(update('2030-11-05T23:45:00Z')).toBe('2030-11-06T00:30:00.000Z');
 expect(update('2030-11-06T02:00:00Z')).toBe('2030-11-06T02:00:00Z');
});
