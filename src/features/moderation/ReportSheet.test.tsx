const mockGoBack=jest.fn();
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({canGoBack:()=>true,goBack:mockGoBack})}));
import {act,fireEvent,render,screen} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {ReportSheet} from './ReportSheet';
import {ContentReportAction} from './ContentReportAction';
import {AccountReportAction} from './AccountReportAction';
import {apiRequest} from '@/lib/api/client';
const mockClose=jest.fn();
jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));
jest.mock('@/components/ui/BottomSheet',()=>({BottomSheet:({title,children,visible}:{title:string;children:React.ReactNode;visible:boolean})=>{const {Text}=require('react-native');return visible?<><Text>{title}</Text>{children}</>:null;}}));
const target={type:'fixture' as const,targetId:'fixture',clubId:'club'};
const show=(el:React.ReactNode)=><ThemeProvider>{el}</ThemeProvider>;
beforeEach(()=>{jest.clearAllMocks();jest.mocked(apiRequest).mockResolvedValue({id:'saved-report'});});
test.each(['fixture','event','share'] as const)('submits %s report without requiring explanation; confirms only after acceptance',async type=>{
 let finish!:(value:unknown)=>void;jest.mocked(apiRequest).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
 await render(show(<ReportSheet target={{...target,type}} onClose={mockClose}/>));
 await fireEvent.press(screen.getByText('Privacy or personal information concern'));await fireEvent.press(screen.getByRole('button',{name:'Submit report'}));
 expect(screen.queryByText('Report received')).toBeNull();expect(screen.getByRole('button',{name:'Submitting…'})).toBeDisabled();
 expect(apiRequest).toHaveBeenCalledWith('/reports',{method:'POST',body:{...target,type,destination:'club',reason:'privacy',explanation:''}});
 await act(()=>finish({id:'accepted'}));expect(screen.getByText('Report received')).toBeTruthy();await fireEvent.press(screen.getByRole('button',{name:'Done'}));expect(mockClose).toHaveBeenCalledTimes(1);
});
test('direct OTB escalation is explicit, confidential and has no automatic email submission',async()=>{
 await render(show(<ReportSheet target={target} onClose={mockClose}/>));await fireEvent.press(screen.getByText('OTB privately'));await fireEvent.press(screen.getByText('Other'));
 await fireEvent.press(screen.getByRole('button',{name:'Submit report'}));expect(apiRequest).toHaveBeenCalledWith('/reports',expect.objectContaining({body:expect.objectContaining({destination:'otb'})}));
 expect(screen.getByText(/isn’t shared with club management/)).toBeTruthy();
});
test('account reports are operator-only and never take a client-provided name snapshot',async()=>{
 await render(show(<ReportSheet target={{type:'account',targetId:'visible-adult',clubId:'club'}} onClose={mockClose}/>));
 expect(screen.queryByText('Club management')).toBeNull();await fireEvent.press(screen.getByText('Username'));await fireEvent.press(screen.getByText('Impersonation'));await fireEvent.press(screen.getByRole('button',{name:'Submit report'}));
 expect(apiRequest).toHaveBeenCalledWith('/reports',{method:'POST',body:{type:'account',targetId:'visible-adult',clubId:'club',destination:'otb',reason:'impersonation',explanation:'',field:'username'}});
});
test('a failed submission retains explanation and never reports success',async()=>{
 jest.mocked(apiRequest).mockRejectedValueOnce(new Error('Synthetic failure'));
 await render(show(<ReportSheet target={target} onClose={mockClose}/>));await fireEvent.press(screen.getByText('Other'));await fireEvent.changeText(screen.getByLabelText('Explanation (optional)'),'Please review this fixture');await fireEvent.press(screen.getByRole('button',{name:'Submit report'}));
 expect(screen.queryByText('Report received')).toBeNull();expect(screen.getByLabelText('Explanation (optional)').props.value).toBe('Please review this fixture');expect(mockClose).not.toHaveBeenCalled();
});
test('requires a reason and prevents rapid duplicate taps',async()=>{
 jest.mocked(apiRequest).mockImplementationOnce(()=>new Promise(()=>{}));await render(show(<ReportSheet target={target} onClose={mockClose}/>));
 await fireEvent.press(screen.getByRole('button',{name:'Submit report'}));expect(apiRequest).not.toHaveBeenCalled();expect(screen.getByText('Choose a reason for your report.')).toBeTruthy();
 await fireEvent.press(screen.getByText('Other'));await act(async()=>{const button=screen.getByRole('button',{name:'Submit report'});await fireEvent.press(button);await fireEvent.press(button);});expect(apiRequest).toHaveBeenCalledTimes(1);
});
test('content report and name report are secondary menu actions',async()=>{
 const tree=await render(show(<ContentReportAction target={target}/>));expect(screen.queryByText('Report content')).toBeNull();await fireEvent.press(screen.getByRole('button',{name:'Content options'}));await fireEvent.press(screen.getByText('Report'));expect(screen.getByText('Report content')).toBeTruthy();await tree.unmount();
 await render(show(<AccountReportAction accountId="visible-adult" clubId="club"/>));await fireEvent.press(screen.getByRole('button',{name:'Member options'}));await fireEvent.press(screen.getByText('Report name or username'));expect(screen.getByText(/reported account cannot read it/)).toBeTruthy();
});

test('an existing account-search name can be reported without adding account identifiers',async()=>{
 await render(show(<ReportSheet target={{type:'account',targetUsername:'visible_player'}} onClose={mockClose}/>));await fireEvent.press(screen.getByText('Impersonation'));await fireEvent.press(screen.getByRole('button',{name:'Submit report'}));
 expect(apiRequest).toHaveBeenCalledWith('/reports',{method:'POST',body:{type:'account',targetUsername:'visible_player',destination:'otb',reason:'impersonation',explanation:'',field:'display_name'}});
});

test('blocking an anonymous share author uses the publication id and leaves the content screen after success',async()=>{
 await render(show(<ContentReportAction target={{type:'share',targetId:'safe-share',clubId:'club'}}/>));
 await fireEvent.press(screen.getByRole('button',{name:'Content options'}));
 await fireEvent.press(screen.getByRole('button',{name:'Block author'}));
 expect(apiRequest).toHaveBeenCalledWith('/me/blocks',{method:'PUT',body:{shareId:'safe-share',clubId:'club',blocked:true}});
 expect(mockGoBack).toHaveBeenCalledTimes(1);
});
