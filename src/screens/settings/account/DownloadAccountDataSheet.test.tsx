import {act,fireEvent,render,screen} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {DownloadAccountDataSheet} from './DownloadAccountDataSheet';
import {downloadAccountData} from '@/features/profile/accountExport';
import {shareTextFile} from '@/lib/share/shareFile';
const mockClose=jest.fn(),mockSession=jest.fn();let mockUser='account';
jest.mock('@/features/auth/useAuth',()=>({useAuth:()=>({state:{status:'signedIn',user:{id:mockUser}}})}));
jest.mock('@/lib/supabase/client',()=>({supabase:{auth:{getSession:()=>mockSession()}}}));
jest.mock('@/features/profile/accountExport',()=>({downloadAccountData:jest.fn()}));
jest.mock('@/lib/share/shareFile',()=>({shareTextFile:jest.fn()}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));
jest.mock('@/components/ui/BottomSheet',()=>({BottomSheet:({children}:{children:React.ReactNode})=><>{children}</>}));
const packet={schema_version:1 as const,account_id:'account',snapshot_at:'2030-01-01T00:00:00Z',records:{profile:{birth_date:'2000-05-17'},games:[{moves:['e4']}],notifications:[{title:'Own inbox'}]},attachments:[{content:'cGFnZQ=='}],authentication:{id:'account'},coverage:{}};
const show=()=>render(<ThemeProvider><DownloadAccountDataSheet onClose={mockClose}/></ThemeProvider>);
const fill=async()=>fireEvent.changeText(screen.getByLabelText('Current password'),'current-password');
beforeEach(()=>{jest.clearAllMocks();mockUser='account';mockSession.mockResolvedValue({data:{session:{user:{id:'account'}}},error:null});jest.mocked(downloadAccountData).mockResolvedValue(packet);jest.mocked(shareTextFile).mockResolvedValue();});
test('requires a password before fetching any account data',async()=>{
 await show();await fireEvent.press(screen.getByRole('button',{name:'Download my data'}));expect(screen.getByText('Enter your current password.')).toBeTruthy();expect(downloadAccountData).not.toHaveBeenCalled();
});
test('downloads the full packet and saves a JSON file, with sensitive temporary-file cleanup enabled',async()=>{
 await show();await fill();await fireEvent.press(screen.getByRole('button',{name:'Download my data'}));expect(downloadAccountData).toHaveBeenCalledWith('account','current-password',expect.any(AbortSignal));
 const file=jest.mocked(shareTextFile).mock.calls[0]![0];expect(file.name).toMatch(/^otb-account-data-\d+\.json$/);expect(file.mimeType).toBe('application/json');expect(file.cleanupAfterSharing).toBe(true);
 expect(JSON.parse(file.content)).toMatchObject(packet);expect(JSON.parse(file.content).device_preferences).toBeDefined();expect(file.content).not.toContain('current-password');expect(mockClose).toHaveBeenCalledTimes(1);
});
test('does not save a partial download after a backend failure',async()=>{
 jest.mocked(downloadAccountData).mockRejectedValueOnce(new Error('Export failed'));await show();await fill();await fireEvent.press(screen.getByRole('button',{name:'Download my data'}));expect(shareTextFile).not.toHaveBeenCalled();expect(mockClose).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'Download my data'})).toBeEnabled();
});
test('duplicate taps are blocked and cancelling aborts the pending request',async()=>{
 let finish!:(value:typeof packet)=>void;jest.mocked(downloadAccountData).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
 await show();await fill();await fireEvent.press(screen.getByRole('button',{name:'Download my data'}));expect(screen.getByRole('button',{name:'Preparing download…'})).toBeDisabled();expect(downloadAccountData).toHaveBeenCalledTimes(1);
 const signal=jest.mocked(downloadAccountData).mock.calls[0]![2]!;await fireEvent.press(screen.getByRole('button',{name:'Cancel download'}));expect(signal.aborted).toBe(true);await act(()=>finish(packet));expect(shareTextFile).not.toHaveBeenCalled();expect(mockClose).toHaveBeenCalledTimes(1);
});
test('unmounting while a request is pending prevents later file creation',async()=>{
 let finish!:(value:typeof packet)=>void;jest.mocked(downloadAccountData).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));const tree=await show();await fill();await fireEvent.press(screen.getByRole('button',{name:'Download my data'}));await tree.unmount();await act(()=>finish(packet));expect(shareTextFile).not.toHaveBeenCalled();expect(mockClose).not.toHaveBeenCalled();
});
test('a changed session cannot receive the previous account’s download',async()=>{
 mockSession.mockResolvedValueOnce({data:{session:{user:{id:'another-account'}}},error:null});await show();await fill();await fireEvent.press(screen.getByRole('button',{name:'Download my data'}));expect(shareTextFile).not.toHaveBeenCalled();expect(mockClose).not.toHaveBeenCalled();
});
