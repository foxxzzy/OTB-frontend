import {useEffect,useState} from 'react';
import {AccessibilityInfo} from 'react-native';

/** Start static until the preference is known; respond to changes while mounted. */
export function useReducedMotion(){
 const [reduced,setReduced]=useState(true);
 useEffect(()=>{
  let mounted=true,changed=false;
  const subscription=AccessibilityInfo.addEventListener('reduceMotionChanged',value=>{changed=true;if(mounted)setReduced(value);});
  void AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(mounted && !changed)setReduced(value);}).catch(()=>{});
  return ()=>{mounted=false;subscription.remove();};
 },[]);
 return reduced;
}
