import {useEffect} from 'react';
import {AppState} from 'react-native';
import {useCurrentTime} from './useCurrentTime';
const mockSet=jest.fn();
jest.mock('react',()=>({...jest.requireActual('react'),useEffect:jest.fn(),useState:(initial:unknown)=>[initial,mockSet]}));
jest.mock('react-native',()=>({AppState:{addEventListener:jest.fn()}}));
test('cached schedule filters tick without a network reload and update immediately on app resume',()=>{
 jest.useFakeTimers({now:new Date('2026-11-07T19:59:59Z')});
 const remove=jest.fn();jest.mocked(AppState.addEventListener).mockReturnValue({remove});
 const start=useCurrentTime();expect(start).toBe(Date.now());
 const cleanup=jest.mocked(useEffect).mock.calls[0][0]() as ()=>void;
 jest.advanceTimersByTime(15_000);expect(mockSet).toHaveBeenLastCalledWith(Date.now());
 jest.setSystemTime(new Date('2026-11-08T10:00Z'));
 jest.mocked(AppState.addEventListener).mock.calls[0][1]('active');
 expect(mockSet).toHaveBeenLastCalledWith(Date.now());
 cleanup();expect(remove).toHaveBeenCalledTimes(1);expect(jest.getTimerCount()).toBe(0);
 jest.useRealTimers();
});
