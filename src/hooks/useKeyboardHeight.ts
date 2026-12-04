import {useEffect,useState} from 'react';
import {Keyboard,Platform} from 'react-native';

/** Shared keyboard state for form screens and modal sheets. */
export function useKeyboardHeight(active=true):number {
  const [height,setHeight]=useState(0);
  useEffect(()=>{
    if(!active){setHeight(0);return;}
    setHeight(Keyboard.metrics?.()?.height ?? 0);
    const show=Keyboard.addListener(Platform.OS==='ios'?'keyboardWillShow':'keyboardDidShow',event=>setHeight(event.endCoordinates.height));
    const hide=Keyboard.addListener(Platform.OS==='ios'?'keyboardWillHide':'keyboardDidHide',()=>setHeight(0));
    return ()=>{show.remove();hide.remove();};
  },[active]);
  return height;
}
