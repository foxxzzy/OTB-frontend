import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { Avatar } from '@/components/ui/Avatar';
import { Text } from '@/components/ui/Text';
import { IconButton } from '@/components/ui/IconButton';
import { SettingsIcon } from '@/components/ui/icons';
import { getInitials } from '@/features/players/playerNames';
import { useDisplayName, useLoadedProfile, useProfile } from '@/features/profile/useProfile';
import { formatUsername } from '@/features/profile/usernames';
import { layout, useTheme } from '@/styles';
import { MembershipNotice } from '@/features/ecf/components/MembershipNotice';

export function ProfileHeader() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const displayName = useDisplayName();
  const username = useLoadedProfile()?.username;
  const { ecfState } = useProfile();
  const identity = ecfState.status === 'ready' ? ecfState.summary.identity : null;
  return (
    <View style={{ paddingHorizontal: layout.screenGutter, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar initials={getInitials(displayName)} size="xlarge" />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="headline" accessibilityRole="header" style={{ fontSize: 23, lineHeight: 28 }}>
            {displayName}
          </Text>
          {username ? <Text variant="detail" tone="secondary" style={{ marginTop: 2 }}>
            {formatUsername(username)}
          </Text> : null}
          {identity && <Text variant="caption" tone="muted" style={{ marginTop: 4 }}>ECF {identity.ecfCode}</Text>}
        </View>
        <IconButton accessibilityLabel="Settings" onPress={() => navigation.navigate('Settings')}>
          <SettingsIcon color={colors.copper} />
        </IconButton>
      </View>
      {identity && <MembershipNotice membership={{ dueDate: identity.membershipDueDate, category: identity.membershipCategory, checkedAt: null }} allowRenew />}
      {identity?.primaryClub && <Text variant="caption" tone="muted">Club · {identity.primaryClub.name}</Text>}
    </View>
  );
}
