import * as Network from 'expo-network';
import {NetworkMonitor} from './NetworkMonitor';
import {connectivity,setConnectivity} from '@/lib/network/connectivity';
jest.mock('expo-network',()=>({getNetworkStateAsync:jest.fn(),addNetworkStateListener:jest.fn()}));
const {create,act}=jest.requireActual('react-test-renderer');
test('OS connectivity evidence updates the store and listeners cannot write after unmount',async()=>{
 const warning=jest.spyOn(console,'error').mockImplementation(()=>{});
 const remove=jest.fn();let update!:(state:Network.NetworkState)=>void;let resolve!:(state:Network.NetworkState)=>void;
 jest.mocked(Network.addNetworkStateListener).mockImplementation(listener=>{update=listener;return {remove};});
 jest.mocked(Network.getNetworkStateAsync).mockReturnValue(new Promise(r=>{resolve=r;}));
 setConnectivity('unknown');let tree:ReturnType<typeof create>;
 try{
  await act(()=>{tree=create(<NetworkMonitor/>);});
  update({isConnected:false});expect(connectivity()).toBe('offline');
  update({isConnected:true,isInternetReachable:true});expect(connectivity()).toBe('online');
  await act(()=>tree.unmount());expect(remove).toHaveBeenCalledTimes(1);
  await act(async()=>resolve({isConnected:false}));update({isConnected:false});expect(connectivity()).toBe('online');
 }finally{warning.mockRestore();setConnectivity('unknown');}
});
