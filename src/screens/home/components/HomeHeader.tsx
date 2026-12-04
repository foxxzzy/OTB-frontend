import {NotificationBell} from '@/features/notifications/NotificationBell';
import {LoadingState} from '@/components/ui/LoadingState';
import { useNavigation } from '@react-navigation/native';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { IconButton } from '@/components/ui/IconButton';
import { SettingsIcon } from '@/components/ui/icons';
import { Text } from '@/components/ui/Text';
import { getInitials } from '@/features/players/playerNames';
import { useDisplayName } from '@/features/profile/useProfile';
import { useEcf } from '@/features/ecf/useEcf';
import { layout, useTheme } from '@/styles';
import { formatSignedNumber } from '@/utils/formatSignedNumber';

export function HomeHeader() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const displayName = useDisplayName();
  const { state } = useEcf();
  const rating = state.status === 'ready' ? state.summary.rating : null;
  const ratingPending=state.status==='loading';
  const ratingLabel = state.status === 'error' ? 'ECF rating'
    : state.status === 'unlinked' ? 'Connect ECF in Settings'
    : rating?.currentRating == null ? 'Unrated · ECF Standard' : `${rating?.currentRating} ECF`;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: layout.screenGutter }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Your profile"
        onPress={() => navigation.navigate('MainTabs', { screen: 'Profile' })}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flexShrink: 1 }}
      >
        <Avatar initials={getInitials(displayName)} />
        <View style={{ flexShrink: 1 }}>
          <Text variant="rowTitle" numberOfLines={1}>
            {displayName}
          </Text>
          {ratingPending?<LoadingState inset={false} variant="text" label="Loading ECF rating" style={{marginTop:3,width:120}}/>:<Text variant="monoSmall" tone="muted" style={{ fontSize: 12.5, marginTop: 3 }}>
            {ratingLabel}
            {rating?.change !== null && rating?.change !== undefined && <Text variant="monoSmall"
              tone={rating.change > 0 ? 'win' : rating.change < 0 ? 'loss' : 'muted'} style={{ fontSize: 12.5 }}>
              {' '}
              {formatSignedNumber(rating.change)}
            </Text>}
          </Text>}
        </View>
      </Pressable>
      <View style={{flexDirection:'row',alignItems:'center',gap:2}}><NotificationBell/>
      <IconButton testID="home-settings" accessibilityLabel="Settings" onPress={()=>navigation.navigate('Settings')}>
        <SettingsIcon color={colors.copper} />
      </IconButton></View>
    </View>
  );
}
