import * as Linking from 'expo-linking';
import { View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { useTheme } from '@/styles';
import { formatShortDate } from '@/utils/formatDate';
import { ECF_MEMBERSHIP_RENEWAL_URL, getEcfMembershipState, isMembershipDate, type EcfMembership, type EcfEventMembershipWarning } from '../membership';

export function MembershipNotice({ membership, allowRenew = false, today }: { membership?: EcfMembership; allowRenew?: boolean; today?: string }) {
  const { colors } = useTheme();
  const toast = useToast();
  const state = getEcfMembershipState(membership?.dueDate, today);
  const red = state === 'urgent' || state === 'expired';
  const color = red ? colors.loss : state === 'expiring' ? colors.warning : state === 'active' ? colors.win : colors.muted;
  const title = isMembershipDate(membership?.dueDate)
    ? `${state === 'expired' ? 'Expired' : 'Expires'} ${formatShortDate(membership.dueDate)}`
    : 'Expiry date unavailable';
  return <View style={{ backgroundColor: colors.surface, borderColor: colors.hairline, borderWidth: 1, borderRadius: 16, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View style={{ flex: 1, gap: 5 }}>
      <Text variant="caption" tone="muted">ECF membership{membership?.category ? ` · ${membership.category}` : ''}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
        <Text variant="bodyStrong" color={red?colors.lossText:state==='expiring'?colors.warningText:state==='active'?colors.win:colors.textMuted} style={{ flexShrink: 1 }}>{title}</Text>
      </View>
    </View>
    {allowRenew && red && <Button label="Renew" accessibilityLabel="Renew ECF membership" variant="secondary" size="small" onPress={async () => {
      try { await Linking.openURL(ECF_MEMBERSHIP_RENEWAL_URL); }
      catch { toast('Couldn’t open the ECF membership portal. Please try again.'); }
    }} />}
  </View>;
}

export function EventMembershipWarning({ warning, dueDate }: { warning: EcfEventMembershipWarning | undefined; dueDate?: string | null }) {
  const { colors } = useTheme();
  if (!warning) return null;
  const color = warning === 'unknown' ? colors.muted : colors.loss;
  const text = warning === 'unknown' ? 'ECF membership date unavailable' : warning === 'expired' ? 'ECF membership expired' : 'ECF expires before this event';
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingBottom: 8 }}>
    <View style={{ width: 17, height: 17, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: color }}>
      <Text variant="caption" color={colors.onAccent}>{warning === 'unknown' ? '?' : '!'}</Text>
    </View>
    <Text variant="caption" color={color===colors.loss?colors.lossText:color===colors.warning?colors.warningText:colors.textMuted} style={{ flex: 1 }}>{text}{isMembershipDate(dueDate) ? ` · ${formatShortDate(dueDate)}` : ''}</Text>
  </View>;
}
