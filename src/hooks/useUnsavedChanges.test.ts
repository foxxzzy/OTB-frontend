import {Alert} from 'react-native';
import {useEffect} from 'react';
import {usePreventRemove} from '@react-navigation/native';
import {useUnsavedChanges} from './useUnsavedChanges';
let mockLeaving=false,mockIndex=0;
const mockRefs:Array<{current:unknown}>=[{current:null},{current:false}];
const mockDispatch=jest.fn();
jest.mock('react',()=>({...jest.requireActual('react'),useState:()=>[mockLeaving,(value:boolean)=>{mockLeaving=value;}],useRef:()=>mockRefs[mockIndex++],useEffect:jest.fn()}));
jest.mock('react-native',()=>({Platform:{OS:'ios'},Alert:{alert:jest.fn()}}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({dispatch:mockDispatch}),usePreventRemove:jest.fn()}));
beforeEach(()=>{jest.clearAllMocks();mockLeaving=false;mockIndex=0;mockRefs[0].current=null;mockRefs[1].current=false;});
test('header, hardware and gesture removal use the same discard guard and resume the original action only after confirmation',async()=>{
  useUnsavedChanges(true);expect(jest.mocked(usePreventRemove).mock.calls[0][0]).toBe(true);
  const action={type:'GO_BACK'};
  jest.mocked(usePreventRemove).mock.calls[0][1]({data:{action}});
  expect(mockDispatch).not.toHaveBeenCalled();
  jest.mocked(Alert.alert).mock.calls[0][2]![1].onPress!();await Promise.resolve();
  mockIndex=0;useUnsavedChanges(true);
  expect(jest.mocked(usePreventRemove).mock.calls.at(-1)![0]).toBe(false);
  jest.mocked(useEffect).mock.calls.at(-1)![0]();expect(mockDispatch).toHaveBeenCalledWith(action);
});
test('saving prevents removal without offering to discard an already submitted write',()=>{
  useUnsavedChanges(false,true);jest.mocked(usePreventRemove).mock.calls[0][1]({data:{action:{type:'GO_BACK'}}});
  expect(Alert.alert).toHaveBeenCalledWith('Saving changes',expect.any(String));expect(mockDispatch).not.toHaveBeenCalled();
});
