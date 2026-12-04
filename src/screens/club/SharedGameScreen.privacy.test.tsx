jest.mock('@/lib/api/client',()=>({apiRequest:jest.fn()}));
import {render,screen,fireEvent} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {SharedGameScreen} from './SharedGameScreen';
import {ClubRecordScreen} from './ClubRecordsScreen';
import {useFocusedData} from '@/hooks/useFocusedData';
import {AppError} from '@/lib/network/errors';
import {replayGame} from '@/features/games/gameReplay';
const mockNavigate=jest.fn(),mockReload=jest.fn();
jest.mock('@/hooks/useFocusedData',()=>({useFocusedData:jest.fn()}));
jest.mock('@react-navigation/native',()=>({useNavigation:()=>({navigate:mockNavigate,goBack:jest.fn()})}));
jest.mock('@/components/layout/Screen',()=>({Screen:({children}:{children:React.ReactNode})=><>{children}</>}));
jest.mock('@/components/layout/ScreenHeader',()=>({ScreenHeader:()=>null}));
jest.mock('@/screens/analysis/AnalysisScreen',()=>({Analysis:()=>null}));
jest.mock('@/features/analysis/engine',()=>({LocalEngineProvider:({children}:{children:React.ReactNode})=><>{children}</>}));
jest.mock('@/features/sharing/sharingRepository',()=>({getShare:jest.fn(),getSharePgn:jest.fn(),moderateShare:jest.fn(),getClubRecord:jest.fn(),getShareRecord:jest.fn()}));
jest.mock('@/components/ui/toast/ToastProvider',()=>({useToast:()=>jest.fn()}));
jest.mock('@/features/chessboard/ChessBoard',()=>({ChessBoard:()=>null}));
const dto={shareId:'publication',whiteDisplayName:'White',blackDisplayName:'Black',startingFen:replayGame([])[0].fen,selectedMoves:['e4','e5'],startPly:1,endPly:2,result:'1-0',eco:null,canManage:true};
const mount=()=>render(<ThemeProvider><SharedGameScreen route={{params:{clubId:'club',shareId:'publication'}} as never} navigation={{} as never}/></ThemeProvider>);
beforeEach(()=>jest.clearAllMocks());
test('the ordinary screen never displays private-row or legacy admin data, including intermediate states',async()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{...dto,opponentName:'Private opponent',owner_id:'Private account',authorName:'Child name'}},reload:mockReload,reloadAfterMutation:mockReload});
 await mount();expect(screen.queryByText(/Private opponent|Child name|Private account/)).toBeNull();expect(screen.queryByText('White vs Black')).toBeNull();
});
test('admins receive the same anonymous ordinary view and explicitly open the independent club-record route',async()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:dto},reload:mockReload,reloadAfterMutation:mockReload});
 await mount();expect(screen.getByText('White vs Black')).toBeTruthy();expect(screen.getByRole('button',{name:'Next'})).toBeTruthy();
 await fireEvent.press(screen.getByRole('button',{name:'Open authorised club record'}));expect(mockNavigate).toHaveBeenCalledWith('ClubRecord',{clubId:'club',shareId:'publication'});
});
test.each([{refreshing:true},{refreshError:new AppError('permission')}])('cached named shares are withheld during access rechecks or failures: %o',async flags=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:{...dto,whiteDisplayName:'Previously permitted name'},...flags},reload:mockReload,reloadAfterMutation:mockReload});
 await mount();expect(screen.queryByText(/Previously permitted name/)).toBeNull();
});
const record={recordId:'record',whiteName:'Child full name',blackName:'Private opponent',whiteEcf:'123456A',blackEcf:null,whiteFide:null,blackFide:null,moves:['e4'],result:'1-0',playedOn:'2030-01-01',colour:'white'};
test('the independently authorised reporting screen can display both identities',async()=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:record},reload:mockReload,reloadAfterMutation:mockReload});
 await render(<ThemeProvider><ClubRecordScreen route={{params:{clubId:'club',recordId:'record'}} as never} navigation={{} as never}/></ThemeProvider>);
 expect(screen.getByText('Child full name vs Private opponent')).toBeTruthy();expect(screen.getByText('White: ECF 123456A')).toBeTruthy();
});
test.each([{refreshing:true},{refreshError:new AppError('permission')}])('revocation/recheck never reuses a previously authorised club record: %o',async flags=>{
 jest.mocked(useFocusedData).mockReturnValue({state:{status:'ready',data:record,...flags},reload:mockReload,reloadAfterMutation:mockReload});
 await render(<ThemeProvider><ClubRecordScreen route={{params:{clubId:'club',recordId:'record'}} as never} navigation={{} as never}/></ThemeProvider>);
 expect(screen.queryByText(/Child full name|Private opponent|123456A/)).toBeNull();
});
