import {Children,isValidElement} from 'react';
import {ScanGameButton} from './ScanGameButton';
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:jest.fn()})}));
jest.mock('@/features/scanning/scanningAvailability',()=>({SCANNING_AVAILABLE:true}));
test('Add a game precedes Scan a scoresheet when scanning is enabled',()=>{
 const view=ScanGameButton({});
 const labels=Children.toArray(view.props.children).filter(isValidElement<{label:string}>).map(c=>c.props.label);
 expect(labels).toEqual(['Add a game','Scan a scoresheet']);
});
test('Home hides the scan action while preserving Add a game',()=>{
 const view=ScanGameButton({showScan:false});
 expect(Children.toArray(view.props.children).filter(isValidElement<{label:string}>).map(c=>c.props.label)).toEqual(['Add a game']);
});
