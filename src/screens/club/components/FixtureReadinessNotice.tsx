import {View} from 'react-native';
import {Text} from '@/components/ui/Text';
import {useTheme} from '@/styles';
import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {captainFixtureStatus} from '@/features/club/fixtureWorkflow';
export function FixtureReadinessNotice({fixture,compact=false}:{fixture:LeagueFixture;compact?:boolean}) {
  const {colors}=useTheme();
  const readiness=fixture.readiness;
  const state=fixture.status==='cancelled'?'cancelled':readiness?.state;
  const status=fixture.captainStatus ?? captainFixtureStatus(fixture);
  const color=status.tone==='ready'?colors.win:status.tone==='waiting'?colors.warning:status.tone==='action'?colors.loss:colors.muted;
  return <View style={{gap:6,borderLeftWidth:3,borderLeftColor:color,paddingLeft:12,paddingVertical:compact?2:10}}>
    <Text variant="bodyStrong" color={colors.ink}>{status.label}{fixture.workflow_stage==='draft'?' · Draft':''}</Text>
    {state!=='cancelled' && state!=='completed' && state!=='postponed' && <>
      <Text tone="secondary">{readiness?.requiredBoards ? `${readiness.confirmedBoards} of ${readiness.requiredBoards} boards confirmed` : 'Number of boards to be set'}</Text>
      {!!status.reason && <Text variant="caption" tone="secondary">{status.reason}</Text>}
    </>}
  </View>;
}
