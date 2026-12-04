import {createContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {Animated,AppState,Easing} from 'react-native';
import {useReducedMotion} from '@/hooks/useReducedMotion';

export const SkeletonPhase=createContext<Animated.Value|null>(null);

/** A single native-driven sweep per loading region, shared by all its shapes. */
export function SkeletonMotion({children}:{children:ReactNode}){
 const phase=useRef(new Animated.Value(0)).current;
 const reduced=useReducedMotion();
 const [active,setActive]=useState(AppState.currentState!=='background' && AppState.currentState!=='inactive');
 useEffect(()=>{
  const subscription=AppState.addEventListener('change',state=>setActive(state==='active'));
  return ()=>subscription.remove();
 },[]);
 useEffect(()=>{
  phase.setValue(0);
  if(reduced || !active)return;
  const animation=Animated.loop(Animated.sequence([
   Animated.timing(phase,{toValue:1,duration:1600,easing:Easing.linear,useNativeDriver:true,isInteraction:false}),
   Animated.delay(350),
  ]));
  animation.start();
  return ()=>{animation.stop();phase.setValue(0);};
 },[phase,reduced,active]);
 return <SkeletonPhase.Provider value={reduced || !active?null:phase}>{children}</SkeletonPhase.Provider>;
}
