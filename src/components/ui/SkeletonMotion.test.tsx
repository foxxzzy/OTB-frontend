import {useEffect} from 'react';
import {Animated,AppState} from 'react-native';
import {SkeletonMotion} from './SkeletonMotion';

let mockReduced=false,mockActive=true;
const mockSetActive=jest.fn(),mockSetValue=jest.fn(),mockStart=jest.fn(),mockStop=jest.fn(),mockRemove=jest.fn();
jest.mock('react',()=>({...jest.requireActual('react'),useState:()=>[mockActive,mockSetActive],useRef:(value:unknown)=>({current:value}),useEffect:jest.fn()}));
jest.mock('@/hooks/useReducedMotion',()=>({useReducedMotion:()=>mockReduced}));
jest.mock('react-native',()=>({
 Animated:{Value:jest.fn(()=>({setValue:mockSetValue})),timing:jest.fn(),delay:jest.fn(),sequence:jest.fn(),loop:jest.fn(()=>({start:mockStart,stop:mockStop}))},
 AppState:{currentState:'active',addEventListener:jest.fn(()=>({remove:mockRemove}))},Easing:{linear:jest.fn()},
}));
beforeEach(()=>{jest.clearAllMocks();mockReduced=false;mockActive=true;});

test('one native-driven non-interaction loop supplies all children and stops on unmount',()=>{
 const tree=SkeletonMotion({children:'content'});
 expect(tree.props.value).not.toBeNull();expect(tree.props.children).toBe('content');
 const cleanup=jest.mocked(useEffect).mock.calls[1][0]() as ()=>void;
 expect(Animated.loop).toHaveBeenCalledTimes(1);
 expect(Animated.timing).toHaveBeenCalledWith(tree.props.value,expect.objectContaining({useNativeDriver:true,isInteraction:false,duration:1600}));
 expect(mockStart).toHaveBeenCalledTimes(1);
 cleanup();expect(mockStop).toHaveBeenCalledTimes(1);expect(mockSetValue).toHaveBeenLastCalledWith(0);
});
test.each(['reduced motion','background'])('%s disables the sweep and leaves static shapes',condition=>{
 mockReduced=condition==='reduced motion';mockActive=condition!=='background';
 const tree=SkeletonMotion({children:null});jest.mocked(useEffect).mock.calls[1][0]();
 expect(tree.props.value).toBeNull();expect(Animated.loop).not.toHaveBeenCalled();
});
test('application state listener pauses background animation and is removed on unmount',()=>{
 SkeletonMotion({children:null});const cleanup=jest.mocked(useEffect).mock.calls[0][0]() as ()=>void;
 const listener=jest.mocked(AppState.addEventListener).mock.calls[0][1];
 listener('background');expect(mockSetActive).toHaveBeenLastCalledWith(false);
 listener('active');expect(mockSetActive).toHaveBeenLastCalledWith(true);
 cleanup();expect(mockRemove).toHaveBeenCalledTimes(1);
});
