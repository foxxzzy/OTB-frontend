import {type ReactNode} from 'react';
import {View as MockView} from 'react-native';
import {render, screen, fireEvent, waitFor} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import type {RootScreenProps} from '@/app/navigation/routes';
import {GameDetailsScreen} from './GameDetailsScreen';
import {EcfResultScreen} from '@/screens/games/EcfResultScreen';
import {getMyGame, setGameMoves, deleteGame, listMyGames} from '@/features/games/gameRepository';
import {getShareEditor, previewShare, saveShare, revokeShare, getShare} from '@/features/sharing/sharingRepository';
import {getEcfResult, getEcfResults, linkEcfResult} from '@/features/ecf/archiveRepository';
import {listClubs} from '@/features/club/clubRepository';
import {replayGame} from '@/features/games/gameReplay';
import type {Game} from '@/features/games/gameTypes';
import type {EcfResult} from '@/features/ecf/archiveTypes';
import type {ShareConfiguration} from '@/features/sharing/types';
import * as Clipboard from 'expo-clipboard';
const mockNavigation = {navigate: jest.fn(), goBack: jest.fn(), setParams: jest.fn()};
const mockToast = jest.fn();
jest.mock('@react-navigation/native', () => ({useNavigation: () => mockNavigation, useFocusEffect: (callback: () => void) => jest.requireActual('react').useEffect(callback, [callback])}));
jest.mock('@/components/layout/Screen', () => ({Screen: ({header, children, footer}: {header?: ReactNode; children: ReactNode; footer?: ReactNode}) => <MockView>{header}{children}{footer}</MockView>}));
jest.mock('@/components/layout/ScreenHeader', () => ({ScreenHeader: ({actions}: {actions: ReactNode}) => <MockView>{actions}</MockView>}));
jest.mock('@/components/layout/StickyFooter', () => ({StickyFooter: ({children}: {children: ReactNode}) => <MockView>{children}</MockView>}));
jest.mock('@/components/ui/BottomSheet', () => ({BottomSheet: ({visible, children}: {visible: boolean; children: ReactNode}) => visible ? <MockView>{children}</MockView> : null}));
jest.mock('@/components/ui/toast/ToastProvider', () => ({useToast: () => mockToast}));
jest.mock('@/features/profile/useProfile', () => ({useDisplayName: () => 'Ethan Fox'}));
jest.mock('@/features/chessboard/ChessBoard', () => ({ChessBoard: (props: object) => <MockView testID="recorded-board" {...props}/>}));
jest.mock('@/features/games/gameRepository', () => ({getMyGame: jest.fn(), setGameMoves: jest.fn(), deleteGame: jest.fn(), listMyGames: jest.fn()}));
jest.mock('@/features/ecf/archiveRepository', () => ({getEcfResult: jest.fn(), getEcfResults: jest.fn(), linkEcfResult: jest.fn()}));
jest.mock('@/features/sharing/sharingRepository', () => ({getShareEditor: jest.fn(), previewShare: jest.fn(), saveShare: jest.fn(), revokeShare: jest.fn(), getShare: jest.fn(), getReportingAccess: async () => [], saveReportingAccess: jest.fn()}));
jest.mock('@/features/club/clubRepository', () => ({listClubs: jest.fn()}));
jest.mock('expo-clipboard', () => ({setStringAsync: jest.fn()}));
jest.mock('expo-linking', () => ({createURL: (path: string) => `otb://${path}`}));
let game: Game, configuration: ShareConfiguration|null;
const result = {id: 'official', played_on: '2026-11-02', opponent_number: '123456', opponent_name: 'Pavan Kumar', domain: 'S', colour: 'white', result: '0-1', event_name: 'SCCA Main League', last_synced_at: '2026-11-10T10:00:00Z', opponent_rating: 1612, player_rating: 1309, recordedGameId: null, needs_review: false} as EcfResult;
function show(official = false) {return render(<ThemeProvider>{official ? <EcfResultScreen {...{route: {params: {resultId: result.id}}} as RootScreenProps<'EcfResult'>}/> : <GameDetailsScreen {...{route: {params: {gameId: game.id}}} as RootScreenProps<'GameDetails'>}/>}</ThemeProvider>);}
async function press(name: string) {
 const exact = screen.queryByRole('button', {name});
 await fireEvent.press(exact ?? await screen.findByRole('button', {name: new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))}));
}
beforeEach(() => {
 jest.clearAllMocks(); configuration = null;
 game = {id: 'saved-game', ecfResultId: null, opponent: {id: 'opponent', name: 'Pavan Kumar', ecfCode: '123456A', fideId: null, createdBy: null}, opponentUsername: null, colour: 'white', result: '0-1', playedOn: '2026-11-02', eventId: null, eventName: 'SCCA Main League', round: '3', timeControl: '90+30', ratingSystem: 'ECF', playerRating: 1309, opponentRating: 1612, eco: null, moves: ['e4', 'e5', 'Nf3', 'Nc6'], scanId: null, scoresheetPageCount: 0};
 jest.mocked(getMyGame).mockImplementation(async () => ({...game}));
 jest.mocked(listMyGames).mockImplementation(async () => [{...game}]);
 jest.mocked(setGameMoves).mockImplementation(async (id, moves) => {if (id !== game.id) throw Error('Wrong game'); game = {...game, moves}; return game;});
 jest.mocked(getShareEditor).mockImplementation(async () => ({moves: game.moves, colour: game.colour, result: game.result, sourceRevision: 'a'.repeat(32), canShareName: false, requiresNameConfirmation: true, configuration}));
 jest.mocked(previewShare).mockImplementation(async (_, input) => ({whiteDisplayName: 'White', blackDisplayName: 'Black', startingFen: replayGame(game.moves)[input.startPly - 1].fen, selectedMoves: game.moves.slice(input.startPly - 1, input.endPly), startPly: input.startPly, endPly: input.endPly, result: '*', eco: null}));
 jest.mocked(saveShare).mockImplementation(async (_, input) => {configuration = {...input, shareId: 'published', isActive: true, suspensionReason: null, version: (configuration?.version ?? 0) + 1}; return {shareId: 'published'};});
 jest.mocked(revokeShare).mockImplementation(async () => {configuration = {...configuration!, isActive: false, suspensionReason: 'revoked'};});
 jest.mocked(getEcfResult).mockResolvedValue(result);
 jest.mocked(getEcfResults).mockResolvedValue({linked: true, results: [result], sync: [], refreshing: false, coverage: 'api_subset'});
 jest.mocked(linkEcfResult).mockImplementation(async (id, link) => {if (id !== game.id) throw Error('Wrong game'); game = {...game, ecfResultId: link};});
 jest.mocked(listClubs).mockResolvedValue([{id: 'club', name: 'Kingston', status: 'approved'}] as never);
});

test('the board, players and one analysis action lead; management stays in the overflow menu', async () => {
 const tree = await show();await screen.findByTestId('recorded-board');
 expect(screen.getByText('Ethan Fox')).toBeTruthy();expect(screen.getByText('Pavan Kumar')).toBeTruthy();expect(screen.getByText('0–1')).toBeTruthy();expect(screen.getByText('Loss')).toBeTruthy();
 expect(screen.queryByText('Official ECF result')).toBeNull();expect(screen.queryByRole('button', {name: 'Edit game'})).toBeNull();expect(screen.queryByRole('button', {name: 'Copy PGN'})).toBeNull();
 await press('Analyse game');expect(mockNavigation.navigate).toHaveBeenCalledWith('Analysis', {gameId: 'saved-game'});
 await press('More actions');await press('Edit game');expect(mockNavigation.navigate).toHaveBeenLastCalledWith('GameEditor', {gameId: 'saved-game'});
 await tree.unmount();
});

test('all replay controls and move selection follow the saved legal sequence without editing it', async () => {
 const tree = await show();await screen.findByTestId('recorded-board');const original = [...game.moves];
 expect(screen.getByTestId('recorded-board')).toHaveProp('fen', replayGame(original)[0].fen);
 expect(screen.getByRole('button', {name: 'First move'})).toBeDisabled();
 await press('Next move');expect(screen.getByTestId('recorded-board')).toHaveProp('fen', replayGame(original)[1].fen);
 await press('Last move');expect(screen.getByTestId('recorded-board')).toHaveProp('fen', replayGame(original)[4].fen);expect(screen.getByRole('button', {name: 'Next move'})).toBeDisabled();
 await press('Previous move');expect(screen.getByTestId('recorded-board')).toHaveProp('fen', replayGame(original)[3].fen);
 await press('First move');await press('1… e5');expect(screen.getByTestId('recorded-board')).toHaveProp('fen', replayGame(original)[2].fen);
 expect(screen.getByTestId('recorded-board').props.onMove).toBeUndefined();expect(game.moves).toEqual(original);expect(setGameMoves).not.toHaveBeenCalled();await tree.unmount();
});

test('PGN stays in the overflow and exports the original private game with correct colours', async () => {
 game = {...game, colour: 'black'};const tree = await show();await screen.findByTestId('recorded-board');
 await press('More actions');await press('Copy PGN');
 expect(Clipboard.setStringAsync).toHaveBeenCalledWith(expect.stringContaining('[White "Pavan Kumar"]'));
 expect(Clipboard.setStringAsync).toHaveBeenCalledWith(expect.stringContaining('[Black "Ethan Fox"]'));await tree.unmount();
});

test('a result-only game imports PGN into its stable ID and becomes a replay immediately', async () => {
 game = {...game, moves: [], ecfResultId: 'official'};const tree = await show();await screen.findByText('Record your game');
 expect(screen.queryByTestId('recorded-board')).toBeNull();expect(screen.getByText('Official ECF result')).toBeTruthy();
 await press('Add game moves');await press('Paste/import PGN');
 await fireEvent.changeText(screen.getByLabelText('PGN'), '[Result "0-1"]\n\n1. d4 d5 2. c4 0-1');await press('Save moves');
 await screen.findByTestId('recorded-board');expect(setGameMoves).toHaveBeenCalledWith('saved-game', ['d4', 'd5', 'c4']);expect(game.ecfResultId).toBe('official');expect(screen.queryByText('Record your game')).toBeNull();expect(screen.getByRole('button', {name: 'Analyse game'})).toBeTruthy();await tree.unmount();
});

test('a failed PGN save keeps the original record and editable PGN; invalid result is rejected', async () => {
 const tree = await show();await screen.findByTestId('recorded-board');await press('More actions');await press('Replace moves from PGN');
 await fireEvent.changeText(screen.getByLabelText('PGN'), '1. e4 e5 1-0');await press('Save moves');
 expect(await screen.findByRole('alert')).toHaveTextContent(/but the game is recorded as/);expect(setGameMoves).not.toHaveBeenCalled();
 await fireEvent.changeText(screen.getByLabelText('PGN'), '1. d4 d5 0-1');jest.mocked(setGameMoves).mockRejectedValueOnce(Error('Save failed'));await press('Save moves');
 expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t save these moves.');expect(screen.getByLabelText('PGN')).toHaveProp('value', '1. d4 d5 0-1');expect(game.moves).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);await tree.unmount();
});

test('editing moves and reporting access remain available long after initial save', async () => {
 const tree = await show();await screen.findByTestId('recorded-board');await press('More actions');await press('Edit moves');await fireEvent.press(screen.getByRole('radio', {name: /On the board/}));
 expect(mockNavigation.navigate).toHaveBeenLastCalledWith('MoveEntry', {gameId: 'saved-game', mode: 'board'});
 await press('More actions');await press('Club reporting access');expect(await screen.findByText(/Allow current administrators/)).toBeTruthy();await tree.unmount();
});

test('sharing can be created, viewed, revoked and created again later without changing the private game', async () => {
 const tree = await show();await screen.findByText('Private game');
 await press('Game sharing');await press('Share Game');await screen.findByText('This game will be shared anonymously.');
 await waitFor(() => expect(screen.getByRole('button', {name: 'Preview Game'})).toBeEnabled());await press('Preview Game');expect(screen.getByText('White vs Black')).toBeTruthy();await press('Share Game');
 await screen.findByText('Shared with clubs');await press('Game sharing');await press('View shared game');expect(mockNavigation.navigate).toHaveBeenLastCalledWith('SharedGame', {shareId: 'published'});
 await press('Game sharing');await press('Stop sharing');expect(revokeShare).not.toHaveBeenCalled();await press('Stop sharing');await waitFor(() => expect(revokeShare).toHaveBeenCalledWith('saved-game', 1));
 await screen.findAllByText('Private game');await press('Share Game');await waitFor(() => expect(screen.getByRole('button', {name: 'Preview Game'})).toBeEnabled());await press('Preview Game');await press('Share Game');
 await screen.findByText('Shared with clubs');expect(saveShare).toHaveBeenCalledTimes(2);expect(game.moves).toHaveLength(4);expect(game.id).toBe('saved-game');await tree.unmount();
});

test('unlinking is confirmed, keeps both records and refreshes verification', async () => {
 game = {...game, ecfResultId: 'official'};const tree = await show();await screen.findByText('Official ECF result');await press('More actions');
 expect(screen.queryByRole('button', {name: 'Link ECF result'})).toBeNull();await press('Unlink ECF result');expect(linkEcfResult).not.toHaveBeenCalled();await press('Unlink ECF result');
 await waitFor(() => expect(linkEcfResult).toHaveBeenCalledWith('saved-game', null));await waitFor(() => expect(screen.queryByText('Official ECF result')).toBeNull());expect(game.moves).toHaveLength(4);await tree.unmount();
});

test('delete requires confirmation and failures preserve the screen', async () => {
 const tree = await show();await screen.findByTestId('recorded-board');await press('More actions');await press('Delete game');expect(deleteGame).not.toHaveBeenCalled();
 jest.mocked(deleteGame).mockRejectedValueOnce(Error('Delete failed'));await press('Delete game');expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t delete this game.');expect(mockNavigation.goBack).not.toHaveBeenCalled();
 jest.mocked(deleteGame).mockResolvedValueOnce();await press('Delete game');expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);await tree.unmount();
});

test('the official result empty state offers board, PGN and existing-game linking through one sheet', async () => {
 jest.mocked(listMyGames).mockResolvedValue([]);const tree = await show(true);await screen.findByText('Official ECF result');expect(screen.queryByTestId('recorded-board')).toBeNull();expect(screen.queryByText('123456')).toBeNull();
 await press('Add game moves');await press('Enter moves on chessboard');expect(mockNavigation.navigate).toHaveBeenLastCalledWith('GameEditor', {ecfResultId: 'official', attachMode: 'board'});
 await press('Add game moves');await press('Paste/import PGN');expect(mockNavigation.navigate).toHaveBeenLastCalledWith('GameEditor', {ecfResultId: 'official', attachMode: 'pgn'});
 await press('Add game moves');await press('Link an existing recorded game');expect(await screen.findByLabelText('Search games')).toBeTruthy();await tree.unmount();
});

test('an inaccessible private record has no edit, delete, sharing or analysis capabilities', async () => {
 jest.mocked(getMyGame).mockResolvedValue(null);const tree = await show();await screen.findByText('Game not found');expect(screen.queryByRole('button', {name: 'More actions'})).toBeNull();expect(screen.queryByRole('button', {name: 'Game sharing'})).toBeNull();expect(getShareEditor).not.toHaveBeenCalled();await tree.unmount();
});

test('optional sharing-service failure does not block replay or analysis', async () => {
 jest.mocked(getShareEditor).mockRejectedValue(Error('Sharing unavailable'));const tree = await show();await screen.findByTestId('recorded-board');await screen.findByText('Sharing status unavailable');
 await press('Analyse game');expect(mockNavigation.navigate).toHaveBeenCalledWith('Analysis', {gameId: game.id});await tree.unmount();
});

test('official linking compares differences and preserves the selected existing game ID and moves', async () => {
 game = {...game, result: '1-0', colour: 'black'};const originalMoves = [...game.moves];const tree = await show(true);await screen.findByText('Record your game');
 await press('Add game moves');await press('Link an existing recorded game');
 await press('Pavan Kumar');expect(screen.getByText('Result: recorded 1-0; ECF 0-1')).toBeTruthy();expect(linkEcfResult).not.toHaveBeenCalled();
 await press('Confirm link despite differences');await waitFor(() => expect(linkEcfResult).toHaveBeenCalledWith('saved-game', 'official', true));
 expect(mockNavigation.navigate).toHaveBeenCalledWith('GameDetails', {gameId: 'saved-game'});expect(game.moves).toEqual(originalMoves);expect(game.id).toBe('saved-game');await tree.unmount();
});

test('a linked official game reuses the recorded layout with replay and permanent editing access', async () => {
 game = {...game, ecfResultId: 'official'};const tree = await show(true);await screen.findByTestId('recorded-board');
 expect(screen.getByText('Official ECF result')).toBeTruthy();expect(screen.queryByRole('button', {name: 'Add game moves'})).toBeNull();
 await press('More actions');await press('Edit game');expect(mockNavigation.navigate).toHaveBeenCalledWith('GameEditor', {gameId: game.id});await tree.unmount();
});

test('ambiguous official results retain their summary and block adding or linking new moves', async () => {
 jest.mocked(getEcfResult).mockResolvedValue({...result, needs_review: true, review_reason: 'Ambiguous official record'});jest.mocked(listMyGames).mockResolvedValue([]);
 const tree = await show(true);await screen.findByText('Ambiguous official record');expect(screen.getByRole('button', {name: 'Add game moves'})).toBeDisabled();
 await press('More actions');expect(screen.queryByRole('button', {name: 'Link an existing recorded game'})).toBeNull();expect(screen.queryByRole('button', {name: 'Delete game'})).toBeNull();await tree.unmount();
});

test('malformed recorded moves stop replay at the last legal position and allow correction', async () => {
 game = {...game, moves: ['e4', 'e5', 'Qh8', 'Nc6']};const tree = await show();await screen.findByTestId('recorded-board');
 expect(screen.getByText(/The next recorded move isn’t legal/)).toBeTruthy();await press('Last move');
 expect(screen.getByTestId('recorded-board')).toHaveProp('fen', replayGame(['e4', 'e5'])[2].fen);await press('Correct moves');await fireEvent.press(screen.getByRole('radio', {name: /Type them/}));
 expect(mockNavigation.navigate).toHaveBeenCalledWith('MoveEntry', {gameId: game.id, mode: 'type'});expect(game.moves).toEqual(['e4', 'e5', 'Qh8', 'Nc6']);await tree.unmount();
});
