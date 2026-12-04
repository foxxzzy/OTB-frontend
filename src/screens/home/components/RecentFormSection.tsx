import {ErrorState} from '@/components/ui/RequestFeedback';
import {LoadingState} from '@/components/ui/LoadingState';
import { View } from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Button} from '@/components/ui/Button';

import { DividedSection } from '@/components/layout/DividedSection';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { Text } from '@/components/ui/Text';
import type { GameOutcome } from '@/features/games/gameTypes';
import { layout,useTheme } from '@/styles';
import { pluralize } from '@/utils/pluralize';
import {getEcfResults} from '@/features/ecf/archiveRepository';
import {officialRecentForm} from '@/features/ecf/recentForm';
import {useFocusedData} from '@/hooks/useFocusedData';
import type { EcfTimeControl } from '@/features/ecf/ecfTypes';


const LETTER: Record<GameOutcome, string> = { win: 'W', draw: 'D', loss: 'L' };
function ConnectEcfLink(){
  const navigation=useNavigation();
  return <Button label="Connect your ECF account" variant="link" onPress={()=>navigation.navigate('ChessIdentitySettings')}/>;
}

export function RecentFormSection({ domain = 'standard',home=false }: { domain?: EcfTimeControl;home?:boolean } = {}) {
  const { colors } = useTheme();
  const {state,reload}=useFocusedData(getEcfResults,'Couldn’t load ECF recent form.',20_000);
  const activity=state.status==='ready' && state.data.linked?officialRecentForm(state.data.results,domain):null;
  const background: Record<GameOutcome, string> = { win: colors.win, draw: colors.chip, loss: colors.loss };
  if(state.status==='loading')return <DividedSection spacing={home?20:28} style={home?{borderTopWidth:0,paddingTop:0}:undefined}><LoadingState inset={false} variant={home?'formResults':'formResultsCompact'} label="Loading ECF recent form"/></DividedSection>;
  if(state.status==='error')return <ErrorState state={state} onRetry={reload}/>;
  if(home){
    if(!state.data.linked)return <View style={{paddingHorizontal:layout.screenGutter,marginTop:12}}><ConnectEcfLink/></View>;
    if(!activity?.recentForm.length)return null;
  }
  if (!activity) return null;
  const form = activity.recentForm;
  const month = activity.month;
  const monthSummary =
    month.games === 0 ? 'No games yet this month.' : `${pluralize(month.games, 'game')} this month, ${pluralize(month.wins, 'win')}.`;

  return (
    <DividedSection spacing={home?20:28} style={home?{borderTopWidth:0,paddingTop:0}:undefined}>
      <SectionHeader title="ECF recent form" aside={`last ${form.length}`} asideMonospace />
      <View style={{ flexDirection: 'row', gap: home?6:5, marginTop: 12 }} accessibilityLabel={`Oldest to newest results: ${form.join(', ')}`}>
        {form.map((outcome, index) => (
          <View
            key={index}
            style={{ width: home?undefined:30, flex: home?1:undefined, minWidth:0, height: home?40:30, borderRadius: home?8:7, alignItems: 'center', justifyContent: 'center', backgroundColor: background[outcome] }}
          >
            <Text variant="sectionLabel" color={outcome === 'draw' ? colors.inkSecondary : outcome==='win'?colors.onWin:colors.onLoss} style={{ fontSize: home?14:12 }}>
              {LETTER[outcome]}
            </Text>
          </View>
        ))}
      </View>
      {!home && <Text variant="caption" tone="secondary" style={{ marginTop: 12 }}>
        {monthSummary}
      </Text>}
    </DividedSection>
  );
}
