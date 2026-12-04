import {useEffect} from 'react';
import {useFormValidation,type FormErrors} from './useFormValidation';
let mockStateIndex=0,mockRefIndex=0;
let mockStates:unknown[]=[],mockRefs:Array<{current:unknown}>=[];
jest.mock('react',()=>({...jest.requireActual('react'),useEffect:jest.fn(),
  useState:(initial:unknown)=>{const i=mockStateIndex++;if(!(i in mockStates))mockStates[i]=initial;return [mockStates[i],(value:unknown)=>{mockStates[i]=typeof value==='function'?value(mockStates[i]):value;}];},
  useRef:(initial:unknown)=>{const i=mockRefIndex++;return mockRefs[i] ?? (mockRefs[i]={current:initial});}}));
type Key='first'|'second';
function render(errors:FormErrors<Key>){mockStateIndex=0;mockRefIndex=0;return useFormValidation<Key>(errors);}
function commit(){jest.mocked(useEffect).mock.calls.at(-1)![0]();}
beforeEach(()=>{jest.clearAllMocks();mockStates=[];mockRefs=[];});
test('submission reveals every error and focuses only the first missing section, then the next after correction',()=>{
  const errors={first:'Enter a name.',second:'Choose a date.'};
  let form=render(errors);const first=jest.fn(),second=jest.fn();
  const firstRef=form.field('first').fieldRef,secondRef=form.field('second').fieldRef;
  if(typeof firstRef==='function')firstRef({reveal:first});if(typeof secondRef==='function')secondRef({reveal:second});
  expect(form.field('first').error).toBeUndefined();expect(form.validate()).toBe(false);
  form=render(errors);commit();
  expect(form.field('first').error).toBe(errors.first);expect(form.field('second').error).toBe(errors.second);
  expect(first).toHaveBeenCalledTimes(1);expect(second).not.toHaveBeenCalled();
  form=render({second:errors.second});expect(form.field('first').error).toBeUndefined();
  expect(form.validate()).toBe(false);render({second:errors.second});commit();expect(second).toHaveBeenCalledTimes(1);
  form=render({});expect(form.validate()).toBe(true);render({});commit();expect(first).toHaveBeenCalledTimes(1);expect(second).toHaveBeenCalledTimes(1);
});
test('resetting a form removes previous submit errors',()=>{
  let form=render({first:'Required.'});form.validate();form=render({first:'Required.'});expect(form.field('first').error).toBeTruthy();
  form.reset();expect(render({first:'Required.'}).field('first').error).toBeUndefined();
});
