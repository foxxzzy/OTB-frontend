import {useRef,useState} from 'react';
import {useNavigation} from '@react-navigation/native';
import {Pressable,View} from 'react-native';
import {Text} from '@/components/ui/Text';
import {CalendarBadge} from '@/components/ui/CalendarBadge';
import {Button} from '@/components/ui/Button';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {switchCommitment} from '@/features/club/schedulingRepository';
import {SchedulingConflictNotice} from '@/features/club/components/SchedulingConflictNotice';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {BackButton} from '@/components/layout/BackButton';
import {respondToFixture} from '@/features/club/fixtureRepository';
import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {isActiveUpcomingFixture,personalFixtureState,personalFixtureLabels} from '@/features/club/fixtureWorkflow';
import {formatEventBadge,formatEventDates,formatStartTime} from '@/features/tournaments/formatTournament';
import {useTheme} from '@/styles';
import {FixtureReadinessNotice} from './FixtureReadinessNotice';
import {CaptainFixtureCard} from './CaptainFixtureCard';
import {FixtureAvailabilityReply} from './FixtureAvailabilityReply';
export const responseLabel={awaiting:'Awaiting confirmation',confirmed:'Confirmed',declined:'Declined'};
export {FixtureAvailabilityReply} from './FixtureAvailabilityReply';
export function FixtureReply({fixture,onChanged,showIntroduction=true}:{fixture:LeagueFixture;onChanged:()=>void;showIntroduction?:boolean}) {
  const [busy,setBusy]=useState(false);const pending=useRef(false);const toast=useToast();
  const [withdrawing,setWithdrawing]=useState(false);
  const state=personalFixtureState(fixture);
  const context=fixture.schedulingContext;const switching=!!context?.conflicts.length;
  if(!fixture.selection || !isActiveUpcomingFixture(fixture) || !['confirmation_requested','confirmed','declined'].includes(state))return null;
  const respond=async(response:'confirmed'|'declined')=>{
    if(pending.current)return;pending.current=true;setBusy(true);
    try{if(response==='confirmed' && switching)await switchCommitment('fixture',fixture.id,context!);else await respondToFixture(fixture.id,response,fixture.selection!.updated_at);setWithdrawing(false);onChanged();}
    catch(error){toast(getErrorMessage(error,'Couldn’t update your reply.'));onChanged();}
    finally{pending.current=false;setBusy(false);}
  };
  return <View style={{gap:10}}>
    {showIntroduction && state==='confirmation_requested' && <Text tone="secondary">You’ve been selected. Review the match details and confirm your place.</Text>}
    {switching && <SchedulingConflictNotice context={context!}/>}
    {switching && !context?.canSwitch && <Text tone="warning">{context?.reason}</Text>}
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
      <Button testID={switching?'fixture-switch':'fixture-confirm'} multiline label={state==='confirmed'?'Confirmed':switching?'Switch and confirm fixture':'Confirm'} disabled={busy||state==='confirmed'||switching && !context?.canSwitch} onPress={()=>respond('confirmed')} style={{flexGrow:1,flexBasis:switching?'100%':undefined}}/>
      <Button multiline label={state==='confirmed'?'Withdraw from fixture':state==='declined'?'Declined':switching?'Keep existing plans':'Decline'} variant="secondary" disabled={busy||state==='declined'} onPress={()=>state==='confirmed'?setWithdrawing(true):respond('declined')} style={{flexGrow:1}}/>
    </View>
    {withdrawing && <BottomSheet visible title="Withdraw from this fixture?" onClose={()=>{if(!busy)setWithdrawing(false);}} headerLeading={<BackButton onPress={()=>{if(!busy)setWithdrawing(false);}}/>}>
      <View style={{gap:14,paddingTop:12}}><Text>Your captain will need to find a replacement for your board.</Text>
      <Button multiline label="Withdraw from fixture" variant="destructive" disabled={busy} onPress={()=>respond('declined')}/>
      <Button multiline label="Keep my place" variant="secondary" disabled={busy} onPress={()=>setWithdrawing(false)}/></View>
    </BottomSheet>}
  </View>;
}
export function fixtureWhen(f:LeagueFixture) {
  return f.starts_at?`${formatEventDates(f.starts_at,null,f.timezone)} · ${formatStartTime(f.starts_at,f.timezone)}`:`${f.fixture_date} · Time to be confirmed`;
}
export function CompactFixture({fixture}:{fixture:LeagueFixture}) {
  const navigation=useNavigation();const {colors}=useTheme();
  const badge=formatEventBadge(fixture.starts_at ?? `${fixture.fixture_date}T12:00:00Z`,fixture.starts_at?fixture.timezone:'UTC');
  return <Pressable accessibilityRole="button" onPress={()=>navigation.navigate('Fixture',{fixtureId:fixture.id})}
    style={({pressed})=>({padding:12,marginBottom:10,borderRadius:16,flexDirection:'row',gap:12,borderWidth:1,borderColor:colors.hairline,backgroundColor:colors.surface,opacity:pressed?0.65:1})}>
    <CalendarBadge {...badge} filled/>
    <View style={{flex:1,minWidth:0,gap:5,paddingVertical:2}}>
      <Text variant="rowTitle">{fixture.teamName} vs {fixture.opponent}</Text>
      <Text variant="caption" tone="secondary">{fixtureWhen(fixture)} · {fixture.clubName}{fixture.selection?.board?` · Board ${fixture.selection.board}`:''}</Text>
      <Text variant="caption" tone={fixture.selection?.response==='confirmed'?'win':'muted'}>{personalFixtureLabels[personalFixtureState(fixture)]}  ›</Text>
    </View>
  </Pressable>;
}
export function FixtureCard({fixture,onChanged,reply=false,management=false,pendingOnly=false}:{fixture:LeagueFixture;onChanged:()=>void;reply?:boolean;management?:boolean;pendingOnly?:boolean}) {
  const {colors}=useTheme();const navigation=useNavigation();
  const state=personalFixtureState(fixture);
  const attention=!management && (state==='confirmation_requested' || state==='availability_requested');
  const badge=formatEventBadge(fixture.starts_at ?? `${fixture.fixture_date}T12:00:00Z`,fixture.starts_at?fixture.timezone:'UTC');
  if(management)return <CaptainFixtureCard fixture={fixture}/>;
  return <View style={{padding:16,borderRadius:16,gap:12,backgroundColor:attention?colors.accentTint:colors.surface,borderWidth:1,borderColor:colors.hairline}}>
    <Pressable accessibilityRole="button" onPress={()=>navigation.navigate('Fixture',{fixtureId:fixture.id,...(management?{manage:true}:{}),...(pendingOnly?{pending:true}:{})})} style={{gap:12,minHeight:48}}>
      <Text variant="micro" tone={attention?'accent':'muted'}>{attention?(state==='availability_requested'?'UPCOMING FIXTURE · AVAILABILITY REQUEST':'UPCOMING FIXTURE · CONFIRMATION NEEDED'):`${fixture.is_home?'HOME':'AWAY'} · ${fixture.status.toUpperCase()}`}</Text>
      <View style={{flexDirection:'row',gap:12,alignItems:'flex-start'}}>
        <CalendarBadge {...badge} filled/>
        <View style={{flex:1,minWidth:0,gap:6}}>
          <Text variant="rowTitle">{fixture.teamName} vs {fixture.opponent}</Text>
          <Text variant="caption" tone="secondary">{fixtureWhen(fixture)}</Text>
          <Text variant="caption" tone="secondary">{[fixture.competition,fixture.division,fixture.venue].filter(Boolean).join(' · ')||fixture.clubName}</Text>
        </View>
      </View>
      {fixture.result && <Text variant="bodyStrong">{fixture.result}</Text>}
      {management ? <FixtureReadinessNotice fixture={fixture} compact/> : <Text variant="bodyStrong" tone={state==='confirmed'?'win':state==='declined'?'loss':'secondary'}>
        {personalFixtureLabels[state]}{fixture.selection?.board?` · Board ${fixture.selection.board}`:''}{fixture.selection?.colour?` · ${fixture.selection.colour}`:''}
      </Text>}
      <Text variant="caption" tone="accent">{management && fixture.canManage?'Manage fixture':'View fixture'} · {fixture.clubName}  ›</Text>
    </Pressable>
    {reply && <><FixtureReply fixture={fixture} onChanged={onChanged}/><FixtureAvailabilityReply fixture={fixture} onChanged={onChanged}/></>}
  </View>;
}
