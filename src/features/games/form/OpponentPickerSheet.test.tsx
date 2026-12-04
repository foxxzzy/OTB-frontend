jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
import { Children, isValidElement, type ReactNode } from 'react';
import { OpponentPickerSheet } from './OpponentPickerSheet';
import {Keyboard} from 'react-native';

let mockIndex = 0;
jest.mock('react', () => ({ ...jest.requireActual('react'), useEffect: jest.fn(), useMemo: (fn: () => unknown) => fn(),useRef:(current:unknown)=>({current}),
  useState: (initial: unknown) => {
    const values = [{ status: 'ready', choices: [{ kind: 'player', playerId: 'manual', name: 'Someone' }] }, 'Someone', { term: 'Someone', users: [], error: null }];
    const index = mockIndex++;
    return [index < values.length ? values[index] : initial, jest.fn()];
  },
}));
jest.mock('@/features/players/playerRepository', () => ({ listMyOpponentChoices: jest.fn(), createManualPlayer: jest.fn() }));
jest.mock('@/features/profile/profileRepository', () => ({ searchUsers: jest.fn() }));

type Props = { children?: ReactNode; label?: string; title?: string };
function props(node: ReactNode): Props[] {
  return Children.toArray(node).flatMap(child => isValidElement<Props>(child) ? [child.props, ...props(child.props.children)] : []);
}
function render(mode: 'all' | 'accounts') {
  mockIndex = 0;
  return OpponentPickerSheet({ visible: true, mode, selected: null, onSelect: jest.fn(), onClose: jest.fn() });
}
test('the account-only picker excludes manual people; the regular game picker preserves them', () => {
  expect(props(render('all')).some(p => p.label === 'Someone')).toBe(true);
  expect(props(render('accounts')).some(p => p.label === 'Someone')).toBe(false);
  expect(props(render('accounts')).some(p => p.label?.startsWith('Add “'))).toBe(false);
  expect(render('accounts').props.title).toBe('Find their OTB account');
});
test('search focuses after modal presentation, not before it can accept keyboard input',()=>{
 const sheet=render('all');
 const input=props(sheet).find(p=>'placeholder' in p) as unknown as {ref:{current:{focus:()=>void}|null}};
 const focus=jest.fn();input.ref.current={focus};
 expect(focus).not.toHaveBeenCalled();sheet.props.onShow!();expect(focus).toHaveBeenCalledTimes(1);
});
test('results preserve input taps and use the sheet keyboard avoidance without adding a second inset',()=>{
 const list=props(render('all')).find(p=>'keyboardShouldPersistTaps' in p);
 expect(list).toEqual(expect.objectContaining({keyboardShouldPersistTaps:'handled',automaticallyAdjustKeyboardInsets:false,keyboardDismissMode:'on-drag'}));
});
test('closing the picker dismisses its keyboard and preserves the close callback',()=>{
 const dismiss=jest.spyOn(Keyboard,'dismiss').mockImplementation(()=>{});const onClose=jest.fn();mockIndex=0;
 OpponentPickerSheet({visible:true,selected:null,onSelect:jest.fn(),onClose}).props.onClose();
 expect(dismiss).toHaveBeenCalledTimes(1);expect(onClose).toHaveBeenCalledTimes(1);dismiss.mockRestore();
});
