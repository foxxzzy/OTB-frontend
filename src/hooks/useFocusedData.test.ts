import {createElement} from 'react';
import {AppState} from 'react-native';
import {useFocusedData} from './useFocusedData';
import {AppError} from '@/lib/network/errors';
import {setConnectivity} from '@/lib/network/connectivity';

jest.mock('@react-navigation/native',()=>({useFocusEffect:(effect:()=>unknown)=>require('react').useEffect(effect,[effect])}));
const {create,act}=jest.requireActual('react-test-renderer');
let tree:ReturnType<typeof create>;
let current:ReturnType<typeof useFocusedData<string[]>>;
function Harness({load,interval}:{load:(signal?:AbortSignal)=>Promise<string[]>;interval?:number}){current=useFocusedData(load,'Couldn’t load games.',interval);return null;}
async function mount(load:(signal?:AbortSignal)=>Promise<string[]>,interval?:number){await act(async()=>{tree=create(createElement(Harness,{load,interval}));});}
// This .ts test uses createElement below to keep the existing test filename.

beforeEach(()=>{jest.useFakeTimers();setConnectivity('unknown');AppState.currentState='active';jest.spyOn(console,'error').mockImplementation(()=>{});});
afterEach(async()=>{await act(()=>tree?.unmount());await jest.advanceTimersByTimeAsync(0);expect(jest.getTimerCount()).toBe(0);jest.restoreAllMocks();jest.useRealTimers();});
test('success with an empty dataset remains a successful empty result',async()=>{
 await mount(async()=>[]);expect(current.state).toMatchObject({status:'ready',data:[]});
});
test('a never resolving loader leaves loading at 20 seconds and aborts its signal',async()=>{
 let signal!:AbortSignal;await mount(async s=>{signal=s!;return new Promise(()=>{});});
 expect(current.state.status).toBe('loading');
 await act(()=>jest.advanceTimersByTimeAsync(20_000));
 expect(current.state).toMatchObject({status:'error',error:{kind:'timeout'}});expect(signal.aborted).toBe(true);
});
test('a failed refresh retains usable data, and rapid retries are coalesced',async()=>{
 let reject!:(error:unknown)=>void;
 const load=jest.fn().mockResolvedValueOnce(['saved game']).mockImplementation(()=>new Promise((_r,no)=>{reject=no;}));
 await mount(load);let first!:Promise<void>,second!:Promise<void>;
 await act(async()=>{first=current.reload();second=current.reload();});
 expect(first).toBe(second);expect(load).toHaveBeenCalledTimes(2);
 expect(current.state).toMatchObject({status:'ready',data:['saved game'],refreshing:true});
 await act(async()=>{reject(new AppError('server'));await first;});
 expect(current.state).toMatchObject({status:'ready',data:['saved game'],refreshing:false,refreshError:{kind:'server'}});
});
test('failure without cached data cannot become an empty result',async()=>{
 await mount(async()=>{throw new AppError('permission');});expect(current.state).toMatchObject({status:'error',error:{kind:'permission'}});
});
test('changed identity and obsolete completion cannot expose the old dataset',async()=>{
 let resolve!:(data:string[])=>void;let signal!:AbortSignal;
 await mount(s=>{signal=s!;return new Promise(r=>{resolve=r;});});
 const next=jest.fn().mockResolvedValue(['new club']);
 await act(async()=>tree.update(createElement(Harness,{load:next})));
 expect(signal.aborted).toBe(true);
 await act(async()=>{resolve(['old club']);});expect(current.state).toMatchObject({status:'ready',data:['new club']});
});
test('polling skips overlapping reads and background, reconnect refreshes, unmount cleans up',async()=>{
 let resolve!:(data:string[])=>void;let signal!:AbortSignal;
 const load=jest.fn().mockImplementationOnce(s=>{signal=s;return new Promise(r=>{resolve=r;});}).mockResolvedValue(['fresh']);
 await mount(load,1000);await act(()=>jest.advanceTimersByTimeAsync(3000));expect(load).toHaveBeenCalledTimes(1);
 await act(async()=>resolve(['first']));AppState.currentState='background';await act(()=>jest.advanceTimersByTimeAsync(2000));expect(load).toHaveBeenCalledTimes(1);
 AppState.currentState='active';await act(()=>jest.advanceTimersByTimeAsync(1000));expect(load).toHaveBeenCalledTimes(2);
 await act(async()=>{setConnectivity('offline');setConnectivity('online');});expect(load).toHaveBeenCalledTimes(3);
 await act(()=>tree.unmount());await act(()=>jest.advanceTimersByTimeAsync(1000));expect(load).toHaveBeenCalledTimes(3);
});
test('unmount aborts work and ignores a platform that resolves it later',async()=>{
 let signal!:AbortSignal;let resolve!:(data:string[])=>void;
 await mount(s=>{signal=s!;return new Promise(r=>{resolve=r;});});
 await act(()=>tree.unmount());expect(signal.aborted).toBe(true);
 await act(async()=>resolve(['obsolete']));expect(current.state.status).toBe('loading');
});

test('explicit loader cancellation ends initial loading without a false empty result',async()=>{
 await mount(async()=>{throw new AppError('cancelled');});expect(current.state).toMatchObject({status:'error',error:{kind:'cancelled'}});
});

test('a post-mutation refresh supersedes an older read without dropping cached data',async()=>{
 let finishOld!:(data:string[])=>void,finishNew!:(data:string[])=>void;let oldSignal!:AbortSignal;
 const load=jest.fn().mockResolvedValueOnce(['unavailable']).mockImplementationOnce(signal=>{oldSignal=signal;return new Promise(resolve=>{finishOld=resolve;});}).mockImplementationOnce(()=>new Promise(resolve=>{finishNew=resolve;}));
 await mount(load);let oldRead!:Promise<void>,newRead!:Promise<void>;
 await act(async()=>{oldRead=current.reload();});
 await act(async()=>{newRead=current.reloadAfterMutation();});
 expect(oldSignal.aborted).toBe(true);expect(load).toHaveBeenCalledTimes(3);expect(oldRead).not.toBe(newRead);
 expect(current.state).toMatchObject({status:'ready',data:['unavailable'],refreshing:true});
 await act(async()=>{finishNew(['available']);await newRead;});
 await act(async()=>{finishOld(['unavailable']);await oldRead;});
 expect(current.state).toMatchObject({status:'ready',data:['available'],refreshing:false});
});
