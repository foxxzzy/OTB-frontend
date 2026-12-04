import {LoadingState} from '@/components/ui/LoadingState';
import { View } from 'react-native';

import { DividedSection } from '@/components/layout/DividedSection';
import { Stat } from '@/components/ui/Stat';
import { Text } from '@/components/ui/Text';
import { getScorePercent, type GameRecord } from '@/features/games/gameStats';
import { pluralize } from '@/utils/pluralize';
import { useEcf } from '@/features/ecf/useEcf';
import type { EcfTimeControl } from '@/features/ecf/ecfTypes';
import { getEcfActivity } from '@/features/ecf/timeControls';

function describeColour(label: string, record: GameRecord): string | null {
  const score = getScorePercent(record);
  return score === null ? null : `${label} ${score}% over ${pluralize(record.games, 'game')}`;
}

export function RecordSection({ domain }: { domain?: EcfTimeControl } = {}) {
  const { state: ecf } = useEcf();
  const activity = ecf.status === 'ready' ? getEcfActivity(ecf.summary, domain) : null;
  if(ecf.status==='loading')return <DividedSection spacing={24}><LoadingState inset={false} variant="stats"/></DividedSection>;
  if (ecf.status !== 'ready') return null;
  if (!activity) return (
    <DividedSection spacing={24}>
      <Text variant="sectionLabel">ECF record</Text>
      <Text variant="caption" tone="muted" style={{ marginTop: 12 }}>
        {ecf.summary.syncStatus === 'queued' || ecf.summary.syncStatus === 'running'
          ? 'Your ECF results are being fetched in the background.'
          : 'ECF results are unavailable. Pull down to refresh.'}
      </Text>
    </DividedSection>
  );
  const record = activity;
  const colours = { white: activity.white, black: activity.black };
  const insight = [describeColour('With White:', colours.white), describeColour('with Black:', colours.black)]
    .filter(Boolean)
    .join('; ');

  return (
    <DividedSection spacing={24}>
      <Text variant="sectionLabel">ECF record · {domain ? domain[0].toUpperCase() + domain.slice(1) : 'all OTB time controls'}</Text>
      <View style={{ flexDirection: 'row', gap: 26, marginTop: 14 }}>
        <Stat size="small" value={record.games} label="games" />
        <Stat size="small" value={record.wins} label="wins" />
        <Stat size="small" value={record.draws} label="draws" />
        <Stat size="small" value={record.losses} label="losses" />
      </View>
      {insight ? (
        <Text variant="caption" tone="secondary" style={{ marginTop: 12 }}>
          {insight}.
        </Text>
      ) : null}
    </DividedSection>
  );
}
