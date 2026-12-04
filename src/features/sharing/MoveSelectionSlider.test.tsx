import {useState} from 'react';
import {fireEvent, render, screen} from '@testing-library/react-native';

import {ThemeProvider} from '@/styles/ThemeProvider';
import {MoveSelectionSlider} from './MoveSelectionSlider';

const changed = jest.fn();
function Example({minimum = 1, maximum = 4, disabled = false}: {minimum?: number; maximum?: number; disabled?: boolean}) {
 const [value, setValue] = useState(minimum);
 return <ThemeProvider><MoveSelectionSlider minimum={minimum} maximum={maximum} value={value} valueLabel={`Ply ${value}`} label="Start move" disabled={disabled} onChange={ply => {changed(ply); setValue(ply);}}/></ThemeProvider>;
}
function touchEvent(x: number, previousX: number, timestamp: number) {
 return {
  nativeEvent: {locationX: x},
  touchHistory: {
   numberActiveTouches: 1, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: timestamp,
   touchBank: [{touchActive: true, startPageX: 16, startPageY: 0, startTimeStamp: 1, previousPageX: previousX, previousPageY: 0, previousTimeStamp: timestamp - 1, currentPageX: x, currentPageY: 0, currentTimeStamp: timestamp}],
  },
 };
}
beforeEach(() => changed.mockClear());

test('touch and drag select discrete half-moves and clamp at both ends of the track', async () => {
 const tree = await render(<Example/>);
 const slider = screen.getByRole('adjustable', {name: 'Start move'});
 await fireEvent(slider, 'layout', {nativeEvent: {layout: {width: 320}}});
 await fireEvent(slider, 'responderGrant', touchEvent(16, 16, 1));
 await fireEvent(slider, 'responderMove', touchEvent(112, 16, 2));
 expect(slider).toHaveProp('accessibilityValue', {min: 1, max: 4, now: 2, text: 'Ply 2'});
 await fireEvent(slider, 'responderMove', touchEvent(600, 112, 3));
 expect(slider).toHaveProp('accessibilityValue', expect.objectContaining({now: 4}));
 await fireEvent(slider, 'responderMove', touchEvent(-100, 600, 4));
 expect(slider).toHaveProp('accessibilityValue', expect.objectContaining({now: 1}));
 expect(changed.mock.calls.every(([ply]) => Number.isInteger(ply) && ply >= 1 && ply <= 4)).toBe(true);
 await tree.unmount();
});

test('precise controls and screen-reader actions advance by one ply in a long game', async () => {
 const tree = await render(<Example minimum={39} maximum={2000}/>);
 const slider = screen.getByRole('adjustable', {name: 'Start move'});
 await fireEvent.press(screen.getByRole('button', {name: 'Next move'}));
 expect(slider).toHaveProp('accessibilityValue', expect.objectContaining({now: 40}));
 await fireEvent(slider, 'accessibilityAction', {nativeEvent: {actionName: 'increment'}});
 expect(slider).toHaveProp('accessibilityValue', expect.objectContaining({now: 41}));
 await fireEvent(slider, 'accessibilityAction', {nativeEvent: {actionName: 'decrement'}});
 await fireEvent.press(screen.getByRole('button', {name: 'Previous move'}));
 expect(slider).toHaveProp('accessibilityValue', expect.objectContaining({now: 39}));
 expect(screen.getByRole('button', {name: 'Previous move'})).toBeDisabled();
 await tree.unmount();
});

test('a one-ply range stays usable without dividing by zero or changing its boundary', async () => {
 const tree = await render(<Example minimum={5} maximum={5}/>);
 expect(screen.getByRole('adjustable')).toHaveProp('accessibilityValue', {min: 5, max: 5, now: 5, text: 'Ply 5'});
 expect(screen.getByRole('button', {name: 'Previous move'})).toBeDisabled();
 expect(screen.getByRole('button', {name: 'Next move'})).toBeDisabled();
 await tree.unmount();
});

test('disabled controls cannot change the range during publication', async () => {
 const tree = await render(<Example disabled/>);
 const slider = screen.getByRole('adjustable');
 await fireEvent.press(screen.getByRole('button', {name: 'Next move'}));
 await fireEvent(slider, 'accessibilityAction', {nativeEvent: {actionName: 'increment'}});
 expect(changed).not.toHaveBeenCalled();
 expect(slider).toHaveProp('accessibilityState', {disabled: true});
 await tree.unmount();
});
