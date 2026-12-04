import {act,fireEvent,render,screen} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {ClubReportsScreen} from './ClubReportsScreen';
import {resolveReport} from '@/features/moderation/reporting';
import {useFocusedData} from '@/hooks/useFocusedData';
import {moderateShare} from '@/features/sharing/sharingRepository';
import type {ReportRecord} from '@/features/moderation/reporting';
const mockReload=jest.fn(),mockAfter=jest.fn(),mockToast=jest.fn(),mockNavigate=jest.fn();
jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@/features/moderation/reporting',()=>({...jest.requireActual('@/features/moderation/reporting'),resolveReport:jest.fn()}));
jest.mock('@/features/sharing/sharingRepository',()=>({moderateShare:jest.fn()}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>mockToast}));
jest.mock('@/components/layout/Screen',()=>({Screen:({children}:{children:React.ReactNode})=><>{children}</>}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:()=>null}));
jest.mock('@/components/ui/BottomSheet',()=>({BottomSheet:({children}:{children:React.ReactNode})=><>{children}</>}));
const row:ReportRecord={id:'report',type:'fixture',targetId:'fixture',reason:'privacy',explanation:'Review fixture text',status:'pending',createdAt:'2030-01-01T00:00:00Z',resolvedAt:null,resolutionNote:null};
const show=()=>render(<ThemeProvider><ClubReportsScreen route={{params:{clubId:'club'}} as never} navigation={{navigate:mockNavigate} as never}/></ThemeProvider>);
const state=(data:ReportRecord[],flags={})=>jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data,...flags},reload:mockReload,reloadAfterMutation:mockAfter});
beforeEach(()=>{jest.clearAllMocks();state([row,{...row,id:'old',status:'dismissed',explanation:'Historical concern'}]);});
test('pending and history are distinct; affected fixture opens its existing authorised management flow',async()=>{
 await show();expect(screen.getByText('Review fixture text')).toBeTruthy();expect(screen.queryByText('Historical concern')).toBeNull();await fireEvent.press(screen.getByRole('button',{name:'View affected content'}));expect(mockNavigate).toHaveBeenCalledWith('Fixture',{fixtureId:'fixture',manage:true});
 await fireEvent.press(screen.getByText('History'));expect(screen.getByText('Historical concern')).toBeTruthy();expect(screen.queryByText('Review fixture text')).toBeNull();
});
test('resolution persists and refreshes only after acceptance; duplicate taps are blocked',async()=>{
 let finish!:()=>void;jest.mocked(resolveReport).mockImplementationOnce(()=>new Promise<void>(resolve=>{finish=resolve;}));await show();await fireEvent.press(screen.getByRole('button',{name:'Review report'}));
 await fireEvent.changeText(screen.getByLabelText('Resolution note (optional)'),'Reviewed and corrected');await fireEvent.press(screen.getByRole('button',{name:'Resolve report'}));expect(mockAfter).not.toHaveBeenCalled();expect(mockToast).not.toHaveBeenCalled();
 expect(resolveReport).toHaveBeenCalledWith('report','resolved','Reviewed and corrected');await act(()=>finish());expect(mockAfter).toHaveBeenCalledTimes(1);expect(mockToast).toHaveBeenCalledWith('Report resolved');
});
test('shared games are hidden using the existing permission-checked sharing action',async()=>{
 state([{...row,type:'share',targetId:'share'}]);jest.mocked(moderateShare).mockResolvedValue();await show();await fireEvent.press(screen.getByRole('button',{name:'Review report'}));await fireEvent.press(screen.getByRole('button',{name:'Remove game from club feed'}));expect(moderateShare).toHaveBeenCalledWith('club','share','hide');expect(resolveReport).not.toHaveBeenCalled();
});
test.each([{refreshing:true},{refreshError:new Error('Role revoked')}])('withholds previously loaded complaints while checking permissions or after failure: %o',async flags=>{
 state([row],flags);await show();expect(screen.queryByText('Review fixture text')).toBeNull();expect(screen.queryByText('Review report')).toBeNull();
});
test('failed resolution remains actionable and is never announced as successful',async()=>{
 jest.mocked(resolveReport).mockRejectedValueOnce(new Error('Role revoked'));await show();await fireEvent.press(screen.getByRole('button',{name:'Review report'}));await fireEvent.press(screen.getByRole('button',{name:'Dismiss report'}));expect(mockToast).not.toHaveBeenCalled();expect(mockAfter).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'Dismiss report'})).toBeEnabled();
});
