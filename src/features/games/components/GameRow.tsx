import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { Text } from '@/components/ui/Text';
import { formatOpeningName, getGameOpening } from '@/features/openings/openingLookup';
import { getInitials } from '@/features/players/playerNames';
import { formatUsername } from '@/features/profile/usernames';
import { layout, listCard, makeStyles, useTheme } from '@/styles';
import { formatShortDate } from '@/utils/formatDate';

import { formatResult, getGameOutcome } from '../gameOutcome';
import type { Game } from '../gameTypes';
import { ColourMarker } from './ColourMarker';
import { OutcomeLabel } from './OutcomeLabel';

interface GameRowProps {
  game: Game;
  onPress: (game: Game) => void;
  card?: boolean;
  caption?: string;
}

// One game in any list (Home, Games, Club, Profile, Opponent). Full-bleed:
// it supplies its own screen gutter and bottom divider. The Games archive opts into cards.
export const GameRow = memo(function GameRow({ game, onPress, card=false, caption }: GameRowProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const outcome = getGameOutcome(game);
  const meta = [game.opponentUsername && formatUsername(game.opponentUsername), game.eventName, formatShortDate(game.playedOn)].filter(Boolean).join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPress(game)}
      style={({ pressed }) => [styles.row, card && {marginHorizontal:layout.screenGutter,marginBottom:listCard.gameSpacing,paddingHorizontal:listCard.gamePadding,borderWidth:1,borderColor:colors.hairline,borderBottomColor:colors.hairline,borderRadius:listCard.radius,backgroundColor:colors.surface}, pressed && { backgroundColor: colors.chip }]}
    >
      <View>
        <Avatar initials={getInitials(game.opponent.name)} size="small" />
        <View style={styles.marker}>
          <ColourMarker colour={game.colour} size={13} outlineColor={colors.background} />
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.nameLine}>
          <Text variant="rowTitle" numberOfLines={1} style={styles.name}>
            {game.opponent.name}
          </Text>
          {game.opponentRating !== null && (
            <Text variant="monoSmall" tone="muted">
              {game.opponentRating}
            </Text>
          )}
        </View>
        <Text variant="footnote" tone="muted" numberOfLines={1} style={styles.meta}>
          {meta}
        </Text>
        <Text variant="footnote" tone="muted" numberOfLines={1} style={styles.opening}>
          {describeGameOpening(game)}
        </Text>
        {caption && <Text variant="caption" tone="muted" style={{marginTop:6}}>{caption}</Text>}
      </View>

      <View style={styles.result}>
        <Text variant="rowTitle" style={styles.score}>
          {formatResult(game.result)}
        </Text>
        <OutcomeLabel outcome={outcome} />
      </View>
    </Pressable>
  );
});

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingVertical: listCard.recordedPaddingVertical,
    paddingHorizontal: layout.screenGutter,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairlineFaint,
  },
  marker: {
    position: 'absolute',
    right: -3,
    bottom: -3,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  name: {
    flexShrink: 1,
  },
  meta: {
    marginTop: 2,
  },
  opening: {
    fontSize: 12,
    marginTop: 1,
    opacity: 0.85,
  },
  result: {
    alignItems: 'flex-end',
    gap: 5,
  },
  score: {
    fontSize: 16,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
  },
}));

function describeGameOpening(game: Game): string {
  const opening = getGameOpening(game);
  if (opening) return formatOpeningName(opening);
  return game.moves.length === 0 ? 'No moves recorded' : 'Opening not identified';
}
