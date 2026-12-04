import { Children, isValidElement, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { DateField } from './DateField';

jest.mock('@react-native-community/datetimepicker', () => ({ __esModule: true, default: 'NativePicker', DateTimePickerAndroid: { open: jest.fn() } }));
jest.mock('@/styles', () => ({ ...jest.requireActual('@/styles'), useTheme: () => ({ colors: {} }) }));
let mockVisible = false;
let mockStateIndex = 0;
const mockSetState = jest.fn();
const mockDraft = new Date('2026-07-10T18:30:00Z');
jest.mock('react', () => ({ ...jest.requireActual('react'),
  useState: () => [mockStateIndex++ === 0 ? mockVisible : mockDraft, mockSetState],
}));

type Props = { children?: ReactNode; label?: string; onPress?: () => void; accessibilityLabel?: string; disabled?: boolean };
function propsIn(node: ReactNode): Props[] {
  return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...propsIn(child.props.children)] : []);
}
function trigger(node: ReactNode) { propsIn(node).find(item => item.accessibilityLabel?.startsWith('Date:'))!.onPress!(); }
beforeEach(() => { mockVisible = false; mockStateIndex = 0; jest.clearAllMocks(); jest.useFakeTimers({now:new Date('2026-07-10T18:00:00Z')}); });
afterEach(() => {jest.useRealTimers();jest.restoreAllMocks();});

test('Android datetime selection commits only after both date and time are confirmed', () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const onChange = jest.fn();
  trigger(DateField({ label: 'Date', value: '', mode: 'datetime', onChange }));
  const dateDialog = jest.mocked(DateTimePickerAndroid.open).mock.calls[0][0];
  expect(dateDialog.timeZoneName).toBe('Europe/London');
  expect(onChange).not.toHaveBeenCalled();
  dateDialog.onValueChange!({ nativeEvent: { timestamp: mockDraft.getTime(), utcOffset: 60 } }, mockDraft);
  expect(onChange).not.toHaveBeenCalled();
  const timeDialog = jest.mocked(DateTimePickerAndroid.open).mock.calls[1][0];
  expect(timeDialog.mode).toBe('time');
  timeDialog.onValueChange!({ nativeEvent: { timestamp: mockDraft.getTime(), utcOffset: 60 } }, mockDraft);
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith('2026-07-10T18:30:00.000Z');
});

test('Android date-only uses a calendar and respects the maximum game date', () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const onChange = jest.fn();
  trigger(DateField({ label: 'Date', value: '2026-07-10', maximum: '2026-07-12', allowPast:true, onChange }));
  const dialog = jest.mocked(DateTimePickerAndroid.open).mock.calls[0][0];
  expect(dialog.display).toBe('calendar');
  expect(dialog.timeZoneName).toBe('UTC');
  expect(dialog.maximumDate?.toISOString()).toBe('2026-07-12T12:00:00.000Z');
  expect(dialog.minimumDate).toBeUndefined();
  dialog.onValueChange!({ nativeEvent: { timestamp: mockDraft.getTime(), utcOffset: 0 } }, mockDraft);
  expect(onChange).toHaveBeenCalledWith('2026-07-10');
});
test('Android scheduling defaults to today and cannot commit an earlier time',()=>{
 jest.replaceProperty(Platform,'OS','android');
 const onChange=jest.fn();trigger(DateField({label:'Date',value:'2020-01-01T10:00:00Z',mode:'datetime',onChange}));
 const dialog=jest.mocked(DateTimePickerAndroid.open).mock.calls[0][0];
 expect(dialog.minimumDate?.toISOString()).toBe('2026-07-10T18:00:00.000Z');
 expect(dialog.value.toISOString()).toBe('2026-07-10T18:00:00.000Z');
 dialog.onValueChange!({nativeEvent:{timestamp:mockDraft.getTime(),utcOffset:60}},mockDraft);
 const time=jest.mocked(DateTimePickerAndroid.open).mock.calls[1][0];
 time.onValueChange!({nativeEvent:{timestamp:0,utcOffset:60}},new Date('2020-01-01T10:00:00Z'));
 expect(onChange).toHaveBeenCalledWith('2026-07-10T18:00:00.000Z');
});
test('game date pickers can still commit historical games',()=>{
 jest.replaceProperty(Platform,'OS','android');
 const onChange=jest.fn();trigger(DateField({label:'Date',value:'2020-01-01',allowPast:true,maximum:'2026-07-10',onChange}));
 const dialog=jest.mocked(DateTimePickerAndroid.open).mock.calls[0][0];
 dialog.onValueChange!({nativeEvent:{timestamp:0,utcOffset:0}},new Date('2020-01-01T12:00:00Z'));
 expect(onChange).toHaveBeenCalledWith('2020-01-01');
});
test('a picker left open cannot commit yesterday after midnight has passed',()=>{
 jest.replaceProperty(Platform,'OS','ios');mockVisible=true;
 const onChange=jest.fn();const nodes=propsIn(DateField({label:'Date',value:'',mode:'datetime',onChange}));
 jest.setSystemTime(new Date('2026-07-11T00:00:05Z'));
 nodes.find(p=>p.label==='Done')!.onPress!();
 expect(onChange).toHaveBeenCalledWith('2026-07-11T00:01:00.000Z');
});

test('iOS cancellation never changes the saved value; Done commits the mockDraft', () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  mockVisible = true;
  const onChange = jest.fn();
  const props = propsIn(DateField({ label: 'Date', value: '', mode: 'datetime', onChange }));
  props.find(item => item.label === 'Cancel')!.onPress!();
  expect(onChange).not.toHaveBeenCalled();
  props.find(item => item.label === 'Done')!.onPress!();
  expect(onChange).toHaveBeenCalledWith('2026-07-10T18:30:00.000Z');
});

test('disabled date fields cannot open a picker', () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  trigger(DateField({ label: 'Date', value: '', disabled: true, onChange: jest.fn() }));
  expect(DateTimePickerAndroid.open).not.toHaveBeenCalled();
});

test('end picker starts at the minimum and clamps earlier selected times',()=>{
 jest.replaceProperty(Platform,'OS','android');
 const onChange=jest.fn();
 trigger(DateField({label:'Date',value:'',mode:'datetime',minimum:'2030-11-05T20:30:00Z',onChange}));
 const dateDialog=jest.mocked(DateTimePickerAndroid.open).mock.calls[0][0];
 expect(dateDialog.value.toISOString()).toBe('2030-11-05T20:30:00.000Z');
 dateDialog.onValueChange!({nativeEvent:{timestamp:mockDraft.getTime(),utcOffset:60}},mockDraft);
 const timeDialog=jest.mocked(DateTimePickerAndroid.open).mock.calls[1][0];
 timeDialog.onValueChange!({nativeEvent:{timestamp:mockDraft.getTime(),utcOffset:60}},mockDraft);
 expect(onChange).toHaveBeenCalledWith('2030-11-05T20:30:00.000Z');
});
