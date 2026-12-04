import {useEffect,useRef,useState} from 'react';
import {Alert,Platform} from 'react-native';
import {useNavigation,usePreventRemove} from '@react-navigation/native';

export function confirmDiscardChanges():Promise<boolean> {
  if(Platform.OS==='web')return Promise.resolve(window.confirm('Discard your unsaved changes?'));
  return new Promise(resolve=>Alert.alert('Discard changes?','Your changes haven’t been saved.',[
    {text:'Keep editing',style:'cancel',onPress:()=>resolve(false)},
    {text:'Discard changes',style:'destructive',onPress:()=>resolve(true)},
  ],{cancelable:true,onDismiss:()=>resolve(false)}));
}
/** Covers the header, gestures and hardware back. Successful saves can leave explicitly. */
export function useUnsavedChanges(dirty:boolean,saving=false) {
  const navigation=useNavigation();
  const [leaving,setLeaving]=useState(false);
  const next=useRef<(()=>void)|null>(null);
  const prompting=useRef(false);
  const leave=(action:()=>void)=>{next.current=action;setLeaving(true);};
  useEffect(()=>{if(leaving && next.current){const action=next.current;next.current=null;action();}},[leaving]);
  usePreventRemove((dirty || saving) && !leaving,({data})=>{
    if(saving){
      if(Platform.OS==='web')window.alert('Please wait for your changes to finish saving.');
      else Alert.alert('Saving changes','Please wait for your changes to finish saving.');
      return;
    }
    if(prompting.current)return;
    prompting.current=true;
    void confirmDiscardChanges().then(discard=>{if(discard)leave(()=>navigation.dispatch(data.action));}).finally(()=>{prompting.current=false;});
  });
  return leave;
}
