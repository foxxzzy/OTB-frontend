import {Pressable, View} from 'react-native';
import {Text} from '@/components/ui/Text';
import {CheckIcon} from '@/components/ui/icons';
import {OutcomeLabel} from '@/features/games/components/OutcomeLabel';
import {formatResult, getGameOutcome} from '@/features/games/gameOutcome';
import type {Game} from '@/features/games/gameTypes';
import type {EcfResult} from '@/features/ecf/archiveTypes';
import {useDisplayName} from '@/features/profile/useProfile';
import {makeStyles, useTheme} from '@/styles';
import {formatShortDate, isValidIsoDate} from '@/utils/formatDate';

export type GameSummaryData = Pick<Game, 'colour'|'result'|'playedOn'|'eventName'|'playerRating'|'opponentRating'|'ratingSystem'> & {opponent: {name: string}};

/** Private owner/official result summary. Ordinary shares never use this model. */
export function GameSummary({game, onOpenOpponent, verified = false}: {game: GameSummaryData; onOpenOpponent?: () => void; verified?: boolean}) {
 const styles = useStyles(), {colors, scheme} = useTheme(), ownerName = useDisplayName();
 const owner = {name: ownerName, rating: game.playerRating};
 const opponent = {name: game.opponent.name || 'Opponent', rating: game.opponentRating};
 const white = game.colour === 'white' ? owner : opponent;
 const black = game.colour === 'black' ? owner : opponent;
 const event = [game.eventName, isValidIsoDate(game.playedOn) ? formatShortDate(game.playedOn) : null].filter(Boolean).join(' · ');
 const player = (colour: 'white'|'black', info: typeof owner) => {
  const content = <>
   <View style={styles.colour}><View style={[styles.dot, {backgroundColor: colour === 'white' ? scheme === 'dark' ? colors.primary : colors.onPrimary : scheme === 'dark' ? colors.onPrimary : colors.primary, borderColor: colors.textMuted}]}/><Text variant="caption" tone="muted">{colour === 'white' ? 'White' : 'Black'}</Text></View>
   <Text variant="playerName" style={styles.name}>{info.name}</Text>
   {info.rating !== null && <Text variant="caption" tone="secondary">{info.rating}{game.ratingSystem ? ` ${game.ratingSystem}` : ''}</Text>}
  </>;
  return onOpenOpponent && game.colour !== colour ? <Pressable testID={`game-${colour}-player`} accessibilityRole="button" accessibilityLabel={`View opponent ${info.name}`} onPress={onOpenOpponent} style={styles.player}>{content}</Pressable> : <View testID={`game-${colour}-player`} style={styles.player}>{content}</View>;
 };
 return <View style={styles.container}>
  {!!event && <Text variant="caption" tone="secondary" align="center">{event}</Text>}
  <View style={styles.match}>
   {player('white', white)}
   <View style={styles.result}><Text variant="score" accessibilityLabel={`Result ${formatResult(game.result)}`}>{formatResult(game.result)}</Text><OutcomeLabel outcome={getGameOutcome(game)} size="regular"/></View>
   {player('black', black)}
  </View>
  {verified && <View style={styles.verified} accessible accessibilityLabel="Official ECF result. ECF does not verify the recorded moves."><CheckIcon color={colors.copper} size={13}/><Text variant="caption" tone="secondary">Official ECF result</Text></View>}
 </View>;
}
const useStyles = makeStyles(() => ({
 container: {gap: 14, paddingTop: 10, paddingBottom: 6},
 match: {flexDirection: 'row', alignItems: 'center', gap: 10},
 player: {flex: 1, minWidth: 0, alignItems: 'center', gap: 5, minHeight: 70, justifyContent: 'center'},
 name: {textAlign: 'center', flexShrink: 1},
 colour: {flexDirection: 'row', alignItems: 'center', gap: 5},
 dot: {height: 8, width: 8, borderRadius: 4, borderWidth: 1},
 result: {alignItems: 'center', gap: 7, flexShrink: 0},
 verified: {flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center'},
}));

/** ECF metadata remains authoritative and separate from the saved move record. */
export function officialGameSummary(result: EcfResult): GameSummaryData {
 return {colour: result.colour, result: result.result, playedOn: result.played_on, eventName: result.event_name, playerRating: result.player_rating, opponentRating: result.opponent_rating, ratingSystem: 'ECF', opponent: {name: result.opponent_name}};
}
