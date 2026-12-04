import {useEffect} from 'react';
import * as Network from 'expo-network';
import {setConnectivity} from '@/lib/network/connectivity';

/** Only explicit OS connectivity evidence produces an Offline message. */
export function NetworkMonitor(){
 useEffect(()=>{
  let active=true;let receivedEvent=false;
  const update=(state:Network.NetworkState)=>{
   if(active)setConnectivity(state.isConnected===false || state.isInternetReachable===false?'offline':state.isConnected===true?'online':'unknown');
  };
  void Network.getNetworkStateAsync().then(state=>{if(!receivedEvent)update(state);},()=>{});
  const subscription=Network.addNetworkStateListener(state=>{receivedEvent=true;update(state);});
  return()=>{active=false;subscription.remove();};
 },[]);
 return null;
}
