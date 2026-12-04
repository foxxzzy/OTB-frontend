import {useEffect,useState} from 'react';
import {AppState} from 'react-native';

/** Re-evaluate local date filters even when cached data has not changed. */
export function useCurrentTime() {
  const [now,setNow]=useState(Date.now());
  useEffect(()=>{
    const update=()=>setNow(Date.now());
    const timer=setInterval(update,15_000);
    const listener=AppState.addEventListener('change',state=>{if(state==='active')update();});
    return ()=>{clearInterval(timer);listener.remove();};
  },[]);
  return now;
}
