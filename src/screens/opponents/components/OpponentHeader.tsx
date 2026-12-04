import { View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { Text } from '@/components/ui/Text';
import { getInitials } from '@/features/players/playerNames';
import type { Player } from '@/features/players/playerTypes';
import { formatUsername } from '@/features/profile/usernames';
import { layout } from '@/styles';

interface OpponentHeaderProps {
  player: Player;
  /** Set when this opponent is an app user. */
  username: string | null;
  /** Rating recorded at the most recent game, e.g. "1796 ECF". */
  lastRecordedRating: string | null;
  enteredByYou: boolean;
}

// Current ratings and clubs come from the ECF via the BFF later; until then
// the page only shows what the user's own games recorded.
export function OpponentHeader({ player, username, lastRecordedRating, enteredByYou }: OpponentHeaderProps) {
  const details = [
    username && formatUsername(username),
    lastRecordedRating && `${lastRecordedRating} at your last game`,
    player.ecfCode && `ECF ${player.ecfCode}`,
    enteredByYou && !username && 'Added by you',
  ].filter(Boolean);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: layout.screenGutter, paddingTop: 10 }}>
      <Avatar initials={getInitials(player.name)} size="large" />
      <View style={{ flexShrink: 1 }}>
        <Text variant="headline" accessibilityRole="header">
          {player.name}
        </Text>
        {details.map((detail) => (
          <Text key={String(detail)} variant="caption" tone="muted" style={{ marginTop: 3 }}>
            {detail}
          </Text>
        ))}
      </View>
    </View>
  );
}
