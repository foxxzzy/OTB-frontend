import { View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { CheckIcon } from '@/components/ui/icons';
import { useTheme } from '@/styles';
import type { ClubAffiliation } from '@/features/club/clubApiTypes';

export function ClubAffiliationBadge({ affiliation, failed, clubCode }: { affiliation?: ClubAffiliation; failed?: boolean; clubCode: string | null }) {
  const { colors } = useTheme();
  const status = failed ? 'unknown' : affiliation?.status ?? 'unknown';
  const color = status === 'affiliated' ? colors.win : status === 'not_affiliated' ? colors.loss : colors.muted;
  const label = status === 'affiliated' ? 'ECF affiliated' : status === 'not_affiliated' ? 'Not listed with this club by ECF'
    : !clubCode ? 'Club ECF code not set' : failed ? 'ECF check unavailable' : 'Affiliation not checked';
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
    <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      {status === 'affiliated' ? <CheckIcon color={colors.onWin} size={12} /> : <Text variant="caption" color={status==='not_affiliated'?colors.onLoss:colors.onAccent}>{status === 'not_affiliated' ? '!' : '?'}</Text>}
    </View>
    <Text variant="caption" color={color===colors.loss?colors.lossText:color===colors.muted?colors.textMuted:color} style={{ flexShrink: 1 }}>{label}</Text>
  </View>;
}
