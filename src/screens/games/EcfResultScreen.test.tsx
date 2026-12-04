import {render, screen, within} from '@testing-library/react-native';
import {ThemeProvider} from '@/styles/ThemeProvider';
import {GameSummary, officialGameSummary, type GameSummaryData} from '@/screens/game-details/components/GameSummary';
import type {EcfResult} from '@/features/ecf/archiveTypes';

jest.mock('@/features/profile/useProfile', () => ({useDisplayName: () => 'Ethan Fox'}));
const result = {colour: 'black', result: '1-0', played_on: '2026-11-02', event_name: 'SCCA Main League', opponent_name: 'Pavan Kumar', player_rating: 1309, opponent_rating: 1612} as EcfResult;
function show(game: GameSummaryData, verified = false) {return render(<ThemeProvider><GameSummary game={game} verified={verified}/></ThemeProvider>);}

test('official summary preserves White/Black, rating snapshots and result perspective', async () => {
 const tree = await show(officialGameSummary(result), true);
 expect(within(screen.getByTestId('game-white-player')).getByText('Pavan Kumar')).toBeTruthy();
 expect(within(screen.getByTestId('game-white-player')).getByText('1612 ECF')).toBeTruthy();
 expect(within(screen.getByTestId('game-black-player')).getByText('Ethan Fox')).toBeTruthy();
 expect(within(screen.getByTestId('game-black-player')).getByText('1309 ECF')).toBeTruthy();
 expect(screen.getByText('Loss')).toBeTruthy();expect(screen.getByText('SCCA Main League · 2 Nov 2026')).toBeTruthy();
 expect(screen.getByLabelText('Official ECF result. ECF does not verify the recorded moves.')).toBeTruthy();await tree.unmount();
});

test('an ECF rating alone never claims that a result is officially verified', async () => {
 const tree = await show(officialGameSummary(result));expect(screen.queryByText('Official ECF result')).toBeNull();await tree.unmount();
});

test('missing optional metadata and ratings do not produce empty placeholders or invalid dates', async () => {
 const tree = await show({...officialGameSummary(result), eventName: null, playedOn: '', playerRating: null, opponentRating: null});
 expect(screen.getByText('Ethan Fox')).toBeTruthy();expect(screen.getByText('Pavan Kumar')).toBeTruthy();expect(screen.queryByText(/null|undefined|NaN/)).toBeNull();expect(screen.queryByText(/ECF/)).toBeNull();await tree.unmount();
});

test('long player names can wrap and the sharer is never assumed to play White', async () => {
 const name = 'Pavan Kumar with a very long chess player name';
 const tree = await show({...officialGameSummary(result), opponent: {name}});
 const player = within(screen.getByTestId('game-white-player')).getByText(name);
 expect(player.props.numberOfLines).toBeUndefined();expect(within(screen.getByTestId('game-black-player')).getByText('Ethan Fox')).toBeTruthy();await tree.unmount();
});

test('White wins and draws use the existing score and outcome semantics', async () => {
 const tree = await show({...officialGameSummary(result), colour: 'white'});expect(screen.getByText('Win')).toBeTruthy();
 await tree.rerender(<ThemeProvider><GameSummary game={{...officialGameSummary(result), result: '1/2-1/2'}}/></ThemeProvider>);
 expect(screen.getByText('½–½')).toBeTruthy();expect(screen.getByText('Draw')).toBeTruthy();await tree.unmount();
});
