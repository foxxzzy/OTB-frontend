import {useEffect} from 'react';
import {Keyboard,Platform} from 'react-native';
import {useKeyboardHeight} from './useKeyboardHeight';
const mockSetHeight=jest.fn(),mockRemove=jest.fn();
const mockListeners=new Map<string,(event:{endCoordinates:{height:number}})=>void>();
jest.mock('react',()=>({...jest.requireActual('react'),useState:()=>[0,mockSetHeight],useEffect:jest.fn()}));
jest.mock('react-native',()=>({Platform:{OS:'ios'},Keyboard:{metrics:jest.fn(),addListener:jest.fn((event:string,listener:(event:{endCoordinates:{height:number}})=>void)=>{mockListeners.set(event,listener);return {remove:mockRemove};})}}));
beforeEach(()=>{jest.clearAllMocks();mockListeners.clear();});
test.each(['ios','android'])('keyboard state follows native show/hide events and cleans up listeners on %s',os=>{
  Object.assign(Platform,{OS:os});jest.mocked(Keyboard.metrics).mockReturnValue({height:300} as never);
  useKeyboardHeight();const cleanup=jest.mocked(useEffect).mock.calls[0][0]() as ()=>void;
  expect(mockSetHeight).toHaveBeenCalledWith(300);
  mockListeners.get(os==='ios'?'keyboardWillShow':'keyboardDidShow')!({endCoordinates:{height:340}});
  expect(mockSetHeight).toHaveBeenCalledWith(340);
  mockListeners.get(os==='ios'?'keyboardWillHide':'keyboardDidHide')!({endCoordinates:{height:0}});
  expect(mockSetHeight).toHaveBeenLastCalledWith(0);
  cleanup();expect(mockRemove).toHaveBeenCalledTimes(2);
});
test('a hidden sheet resets keyboard state without registering listeners',()=>{
  useKeyboardHeight(false);jest.mocked(useEffect).mock.calls[0][0]();
  expect(mockSetHeight).toHaveBeenCalledWith(0);expect(Keyboard.addListener).not.toHaveBeenCalled();
});
