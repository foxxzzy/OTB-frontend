import {AccountReportAction} from '@/features/moderation/AccountReportAction';
import { View } from 'react-native';
import { Text } from '@/components/ui/Text';
import type { ClubPlayerRatings } from '../clubApiTypes';

const columns = [
  { key: 'standard', label: 'Std' }, { key: 'rapid', label: 'Rapid' }, { key: 'blitz', label: 'Blitz' },
] as const;

export function ClubPlayerListHeader() {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
    <Text variant="caption" tone="muted" style={{ flex: 1 }}>Player</Text>
    {columns.map(column => <Text key={column.key} variant="caption" tone="muted" align="right" style={{ width: 44 }}>{column.label}</Text>)}
  </View>;
}

export function ClubPlayerRow({ name, ratings, detail, accountId }: { name: string; ratings?: ClubPlayerRatings; detail?: string; accountId?:string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 }}>
    <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={2}>{name}{detail ? <Text variant="caption" tone="muted"> · {detail}</Text> : null}</Text>
    {columns.map(column => <Text key={column.key} variant="bodyStrong" align="right" style={{ width: 44 }}
      accessibilityLabel={`ECF ${column.key}: ${ratings?.[column.key] ?? 'unavailable'}`}>
      {ratings?.[column.key] ?? '—'}
    </Text>)}
    {accountId&&<AccountReportAction accountId={accountId}/>}
  </View>;
}
