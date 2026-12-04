import {useEffect} from 'react';
import {AccessibilityInfo} from 'react-native';
import {useReducedMotion} from './useReducedMotion';

const mockSetReduced=jest.fn(),mockRemove=jest.fn();
jest.mock('react',()=>({...jest.requireActual('react'),useState:()=>[true,mockSetReduced],useEffect:jest.fn()}));
jest.mock('react-native',()=>({AccessibilityInfo:{isReduceMotionEnabled:jest.fn(),addEventListener:jest.fn(()=>({remove:mockRemove}))}}));
beforeEach(()=>jest.clearAllMocks());

test.each([true,false])('starts static until the native preference resolves (%s) and listens for updates',async reduced=>{
 jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(reduced);
 expect(useReducedMotion()).toBe(true);
 const cleanup=jest.mocked(useEffect).mock.calls[0][0]() as ()=>void;
 await Promise.resolve();expect(mockSetReduced).toHaveBeenLastCalledWith(reduced);
 expect(AccessibilityInfo.addEventListener).toHaveBeenCalledWith('reduceMotionChanged',expect.any(Function));
 jest.mocked(AccessibilityInfo.addEventListener).mock.calls[0][1](!reduced);
 expect(mockSetReduced).toHaveBeenLastCalledWith(!reduced);
 cleanup();expect(mockRemove).toHaveBeenCalledTimes(1);
});
test('a newer accessibility change is not overwritten by the initial async lookup',async()=>{
 let resolve!:(value:boolean)=>void;
 jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockReturnValue(new Promise(done=>{resolve=done;}));
 useReducedMotion();jest.mocked(useEffect).mock.calls[0][0]();
 jest.mocked(AccessibilityInfo.addEventListener).mock.calls[0][1](true);
 resolve(false);await Promise.resolve();expect(mockSetReduced.mock.calls).toEqual([[true]]);
});
test('late lookups do not update an unmounted skeleton',async()=>{
 let resolve!:(value:boolean)=>void;
 jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockReturnValue(new Promise(done=>{resolve=done;}));
 useReducedMotion();const cleanup=jest.mocked(useEffect).mock.calls[0][0]() as ()=>void;
 cleanup();resolve(false);await Promise.resolve();expect(mockSetReduced).not.toHaveBeenCalled();
});
test('unavailable preference keeps placeholders static',async()=>{
 jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockRejectedValue(new Error('Unavailable'));
 useReducedMotion();jest.mocked(useEffect).mock.calls[0][0]();
 await Promise.resolve();await Promise.resolve();expect(mockSetReduced).not.toHaveBeenCalled();
});
