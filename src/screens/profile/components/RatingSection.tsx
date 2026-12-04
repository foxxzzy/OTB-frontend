import {ErrorState} from '@/components/ui/RequestFeedback';
import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';
import { useState } from 'react';
import { DividedSection } from '@/components/layout/DividedSection';
import { Text } from '@/components/ui/Text';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { filterRatingHistory, formatRatingDate, type RatingRange } from '@/features/ecf/ratingHistory';
import { useEcf } from '@/features/ecf/useEcf';
import type { EcfTimeControl } from '@/features/ecf/ecfTypes';
import { getEcfRating } from '@/features/ecf/timeControls';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { formatSignedNumber } from '@/utils/formatSignedNumber';
import { RatingChart } from './RatingChart';

const RANGES: RatingRange[] = ['3M', '6M', '1Y', 'All'];

export function RatingSection({ domain = 'standard' }: { domain?: EcfTimeControl }) {
  const navigation = useNavigation();
  const { state, reload } = useEcf();
  const [range, setRange] = useState<RatingRange>('1Y');
  if (state.status === 'loading') return <DividedSection spacing={26}><LoadingState inset={false} variant="chart" /></DividedSection>;
  if (state.status === 'unlinked') return (
    <DividedSection spacing={26}>
      <EmptyState title="Connect your ECF identity" message="See your current official Standard rating and recent form."
        action={{ label: 'Connect ECF', onPress: () => navigation.navigate('ChessIdentitySettings') }} />
    </DividedSection>
  );
  if (state.status === 'error') return (
    <DividedSection spacing={26}>
      <ErrorState title="Couldn’t load your ECF rating" state={state} onRetry={reload}/>
    </DividedSection>
  );
  const rating = getEcfRating(state.summary, domain);
  const { currentRating, effectiveDate, change, history } = rating ?? { currentRating: null, effectiveDate: null, change: null, history: [] };
  const label = domain[0].toUpperCase() + domain.slice(1);
  const points = filterRatingHistory(history, range);
  const pending = state.summary.syncStatus === 'queued' || state.summary.syncStatus === 'running';
  return (
    <DividedSection spacing={26}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flexShrink: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Text variant="statNumber" style={{ fontSize: 34, lineHeight: 38, letterSpacing: -0.8 }}>
              {currentRating ?? (pending ? 'Updating…' : 'No rating yet')}
            </Text>
            {change !== null && <Text variant="mono" tone={change > 0 ? 'win' : change < 0 ? 'loss' : 'muted'}>{formatSignedNumber(change)}</Text>}
          </View>
          <Text variant="footnote" tone="muted" style={{ marginTop: 6 }}>
            ECF {label}{effectiveDate ? ` · published ${formatRatingDate(effectiveDate)}` : ''}
          </Text>
        </View>
        {history.length > 0 && <SegmentedControl size="small" options={RANGES.map(value => ({ value, label: value }))}
          value={range} onChange={setRange} />}
      </View>
      {points.length > 0 ? <>
        <RatingChart points={points} label={label} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
          <Text variant="monoMicro" tone="muted">{formatRatingDate(points[0].effectiveDate)}</Text>
          <Text variant="monoMicro" tone="muted">{formatRatingDate(points[points.length - 1].effectiveDate)}</Text>
        </View>
        {points.length === 1 && <Text variant="detail" tone="muted" style={{ marginTop: 10 }}>More rating points will appear as ECF ratings are refreshed.</Text>}
      </> : <Text variant="detail" tone="muted" style={{ marginTop: 18 }}>
        {history.length ? 'No rating observations in this period. Select All to see your history.' : 'No saved rating history yet.'}
      </Text>}
      {pending && <Text variant="detail" tone="muted" style={{ marginTop: 12 }}>Updating your ECF rating and form in the background.</Text>}
      {state.summary.syncError && !state.refreshError && <Text variant="detail" tone="warning" style={{ marginTop: 12 }}>{state.summary.syncError}</Text>}
    </DividedSection>
  );
}
