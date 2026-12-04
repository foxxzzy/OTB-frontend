import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Text } from '@/components/ui/Text';
import { ClockIcon, ClubIcon, GamesIcon, PlusIcon } from '@/components/ui/icons';
import { layout, useTheme } from '@/styles';

export function ClubManagementBubbles({ clubId, memberCount, expiringCount }: { clubId: string; memberCount: number; expiringCount: number }) {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const actions = [
    { label: 'Shared games', Icon: GamesIcon, color: colors.accent, count: 0, onPress: () => navigation.navigate('ClubGames', { clubId }) },
    { label: 'Members', Icon: ClubIcon, color: colors.inkSecondary, count: memberCount, onPress: () => navigation.navigate('Members', { clubId }) },
    { label: 'Expiring ECF', Icon: ClockIcon, color: expiringCount ? colors.loss : colors.warning, count: expiringCount, onPress: () => navigation.navigate('ClubMemberships', { clubId }) },
    { label: 'Post event', Icon: PlusIcon, color: colors.onAccent, count: 0, onPress: () => navigation.navigate('ClubEvents', { clubId, create: true }) },
  ];
  return <View style={{ paddingHorizontal: layout.screenGutter, marginTop: 24, flexDirection: 'row', gap: 12 }}>
    {actions.map(({ label, Icon, color, count, onPress }) => <Pressable key={label} accessibilityRole="button"
      accessibilityLabel={`${label}${count ? `, ${count}` : ''}`} onPress={onPress}
      style={({ pressed }) => ({ flex: 1, minWidth: 0, alignItems: 'center', gap: 10, opacity: pressed ? 0.65 : 1 })}>
      <View style={{ width: '100%', maxWidth: 68, aspectRatio: 1, borderRadius: 100, alignItems: 'center', justifyContent: 'center',
        backgroundColor: label === 'Post event' ? colors.accent : label === 'Shared games' ? colors.accentTint : colors.chip }}>
        <Icon color={color} size={25} />
        {count > 0 && <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 21, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 12,
          backgroundColor: label === 'Expiring ECF' ? colors.loss : colors.surface, borderWidth: 2, borderColor: colors.background }}>
          <Text variant="micro" color={label === 'Expiring ECF' ? colors.onLoss : colors.ink} align="center">{count > 99 ? '99+' : count}</Text>
        </View>}
      </View>
      <Text variant="bodyStrong" align="center" style={{ fontSize: 12, lineHeight: 17 }} numberOfLines={2}>{label}</Text>
    </Pressable>)}
  </View>;
}
