import {ContentReportAction} from '@/features/moderation/ContentReportAction';
import {ErrorState} from '@/components/ui/RequestFeedback';
import * as Linking from 'expo-linking';
import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import type { RootScreenProps } from '@/app/navigation/routes';
import { DividedSection } from '@/components/layout/DividedSection';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { StickyFooter } from '@/components/layout/StickyFooter';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { KeyValueRow } from '@/components/ui/KeyValueRow';
import { LoadingState } from '@/components/ui/LoadingState';
import { Text } from '@/components/ui/Text';
import { ToggleButton } from '@/components/ui/ToggleButton';
import { useToast } from '@/components/ui/toast/ToastProvider';
import {
  formatEntryFee,
  formatEventRating,
  formatEventTimeControl,
  formatEventDates,
  formatShortDate,
  formatStartTime,
} from '@/features/tournaments/formatTournament';
import { getMyPlan, getTournament, setMyPlan } from '@/features/tournaments/tournamentRepository';
import { getClubRsvp } from '@/features/club/clubRepository';
import {NO_PLAN,type Tournament, type TournamentPlan } from '@/features/tournaments/tournamentTypes';
import { useFocusedData } from '@/hooks/useFocusedData';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import { layout } from '@/styles';

import { TournamentSections } from './components/TournamentSections';
import {ClubEventRsvpActions} from './components/ClubEventRsvpActions';
import { ClubEventAttendance } from './components/ClubEventAttendance';
import {PersonalEventManagement} from './components/PersonalEventManagement';
import { ClubEventManagement } from './components/ClubEventManagement';
import type { ClubRsvp } from '@/features/club/clubApiTypes';

export function TournamentScreen({ route }: RootScreenProps<'Tournament'>) {
  const { tournamentId } = route.params;
  const load = useCallback((signal?:AbortSignal)=>getTournament(tournamentId,signal),[tournamentId]);
  const { state, reload } = useFocusedData(load, 'We couldn’t load this event.');

  if (state.status === 'ready' && state.data) return <TournamentDetails key={tournamentId} tournament={state.data} onRefresh={reload} />;

  return (
    <Screen header={<ScreenHeader />}>
      {state.status === 'loading' && <LoadingState variant="detail" />}
      {state.status === 'error' && (
        <ErrorState title="Couldn’t load this event" state={state} onRetry={reload}/>
      )}
      {state.status === 'ready' && <EmptyState title="Event not found" message="It may have been cancelled or removed." />}
    </Screen>
  );
}

// Saved / going are the user's own plans (`user_events`). Entering happens
// on the organiser's site; eligibility for the user's rating comes later
// with ECF verification (BFF).
function TournamentDetails({ tournament, onRefresh }: { tournament: Tournament; onRefresh: () => void }) {
  const loadPlans=useCallback(async(signal?:AbortSignal)=>{
    const [plan,rsvp]=await Promise.all([getMyPlan(tournament.id,signal),tournament.clubId?getClubRsvp(tournament.id,signal):Promise.resolve(null)]);
    return {plan,rsvp};
  },[tournament.id,tournament.clubId]);
  const plans=useFocusedData(loadPlans,'Couldn’t load your attendance.');
  const initialPlan=plans.state.status==='ready'?plans.state.data.plan:NO_PLAN;
  const initialRsvp=plans.state.status==='ready'?plans.state.data.rsvp:null;
  const canRespond=plans.state.status==='ready' && !plans.state.refreshError;

  const navigation = useNavigation();
  const showToast = useToast();
  const [plan, setPlan] = useState(initialPlan);
  const [isSaving, setIsSaving] = useState(false);
  const [rsvp, setRsvp] = useState(initialRsvp);
  const [attendanceRefresh, setAttendanceRefresh] = useState(0);
  useEffect(() => setRsvp(initialRsvp), [initialRsvp]);
  useEffect(() => setPlan(initialPlan), [initialPlan]);
  const refreshEvent = () => { onRefresh();void plans.reload(); setAttendanceRefresh(value => value + 1); };

  // Optimistic: the toggle flips at once and reverts if the write fails.
  const updatePlan = async (next: TournamentPlan) => {
    if (isSaving || !canRespond) return;
    const previous = plan;
    setPlan(next);
    setIsSaving(true);
    try {
      await setMyPlan(tournament.id, next,tournament.attendanceVersion ?? 1);
    } catch (error) {
      setPlan(previous);
      showToast(getErrorMessage(error, 'We couldn’t update this event.'));
    } finally {
      setIsSaving(false);
    }
  };

  const openLink = async (url: string) => {
    try {
      if (!['https:', 'http:'].includes(new URL(url).protocol)) throw new Error('Unsupported event URL');
      await Linking.openURL(url);
    } catch {
      showToast('Couldn’t open the event page');
    }
  };

  const fee = tournament.entryFeePence===0 ? null : formatEntryFee(tournament.entryFeePence);
  const clubFees=[
    {label:'Members',value:tournament.memberEntryFeePence ?? (tournament.clubVisibility!=='public'?tournament.entryFeePence:null)},
    ...(tournament.clubVisibility==='public'?[{label:'Non-members',value:tournament.entryFeePence}]:[]),
  ].filter(row=>row.value!==0);
  const format = [
    tournament.rounds !== null && { label: 'Rounds', value: String(tournament.rounds) },
    formatEventTimeControl(tournament) && { label: 'Time control', value: formatEventTimeControl(tournament) },
    (tournament.ratingSystems.length > 0 || tournament.ratingStatus === 'unrated') && { label: 'Rated', value: formatEventRating(tournament) },
  ].filter((row): row is { label: string; value: string } => Boolean(row));
  const details = [
    tournament.personal && fee && { label: 'Cost', value: fee },
    tournament.personal && tournament.endsAt && { label: 'Ends', value: `${formatShortDate(tournament.endsAt,tournament.timezone)} · ${formatStartTime(tournament.endsAt,tournament.timezone)}` },
    tournament.entriesCloseOn && { label: 'Entries close', value: formatShortDate(tournament.entriesCloseOn) },
    tournament.organiser && { label: 'Organiser', value: tournament.organiser },
  ].filter((row): row is { label: string; value: string } => Boolean(row));

  const header = (
    <ScreenHeader
      actions={
        <View style={{flexDirection:'row',alignItems:'center'}}><ToggleButton
          label={plan.saved ? 'Saved' : 'Save'}
          disabled={isSaving||!canRespond}
          isActive={plan.saved}
          onPress={() => updatePlan({ ...plan, saved: !plan.saved })}
          shape="pill"
          style={{ marginRight: 6 }}
        />{tournament.clubId && <ContentReportAction target={{type:'event',targetId:tournament.id,clubId:tournament.clubId}}/>}</View>
      }
    />
  );

  const footer = tournament.clubId || tournament.personal ? undefined : (
    <StickyFooter>
      {fee && (
        <View>
          <Text variant="sheetTitle">{fee}</Text>
          <Text variant="micro" tone="muted" style={{ marginTop: 4 }}>
            entry
          </Text>
        </View>
      )}
      <View style={{flex:1}}>{canRespond && <ClubEventRsvpActions tournament={tournament} rsvp={plan.going?'going':null}
        onChanged={next=>setPlan(previous=>({...previous,saved:true,going:next==='going'}))} onRefresh={refreshEvent}/>}</View>
      {tournament.entryUrl && <Button label="Enter tournament" onPress={() => openLink(tournament.entryUrl!)} style={{ flex: 1 }} />}
    </StickyFooter>
  );

  return (
    <Screen header={header} footer={footer} bottomSpacing={24} onRefresh={refreshEvent}>
      {tournament.cancelled && <Text variant="bodyStrong" tone="warning" style={{ padding: layout.screenGutter }}>{tournament.skipped?'This date has been skipped.':tournament.seriesSuspended?'This date is suspended by the recurring series.':'This event has been cancelled.'}</Text>}
      <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 8 }}>
        {tournament.personal && <Text variant="sectionLabel" tone="accent" style={{paddingHorizontal:layout.screenGutter,marginBottom:8}}>Private to you</Text>}
      {tournament.clubId && <Text variant="sectionLabel" tone="accent" style={{ marginBottom: 8 }}>
          {tournament.clubName ?? 'Club event'} · {tournament.clubVisibility === 'members' ? 'Members only' : 'Public club event'}
        </Text>}
        <Text variant="screenTitle" accessibilityRole="header" style={{ fontSize: 25 }}>
          {tournament.name}
        </Text>
        <Text variant="body" tone="secondary" style={{ marginTop: 7, fontSize: 14 }}>
          {formatEventDates(tournament.startsAt, tournament.endsAt, tournament.timezone)}
          {tournament.allDay ? ' · All day' : ` · starts ${formatStartTime(tournament.startsAt, tournament.timezone)}`}
          {tournament.venue ? `\n${tournament.venue}` : ''}
          {tournament.address ? `\n${tournament.address}` : ''}
        </Text>
      </View>

      {plans.state.status==='error' && <ErrorState state={plans.state} onRetry={plans.reload}/>}
      <PersonalEventManagement event={tournament}/>
      {tournament.clubId && <ClubEventManagement tournament={tournament} onSaved={refreshEvent} />}

      {tournament.clubId && clubFees.length>0 && <DividedSection>
        <Text variant="sectionLabel" style={{ marginBottom: 6 }}>Entry cost</Text>
        {clubFees.map((row,index)=><KeyValueRow key={row.label} label={row.label} value={formatEntryFee(row.value) ?? 'Not specified'} isLast={index===clubFees.length-1}/>)}
      </DividedSection>}

      {(tournament.clubId || tournament.personal) && !tournament.cancelled && <DividedSection>
        {!tournament.personal && !tournament.canRsvp ? <Button label="Join this club to RSVP" variant="secondary" onPress={() => navigation.navigate('ClubJoin', { clubId: tournament.clubId! })} /> : <>
        <Text variant="sectionLabel" style={{ marginBottom: 12 }}>Will you be there?</Text>
        {plans.state.status==='loading' && <LoadingState variant="actions" inset={false}/>}
        {canRespond && <ClubEventRsvpActions tournament={tournament} rsvp={tournament.personal?(plan.going?'going':null):rsvp} onChanged={next=>{if(tournament.personal)setPlan(previous=>({...previous,saved:true,going:next==='going'}));else setRsvp(next);setAttendanceRefresh(v=>v+1);}} onRefresh={refreshEvent}/>}
        {canRespond && (tournament.personal?plan.going:!!rsvp) && <Text variant="caption" tone="muted" style={{ marginTop: 8 }}>Tap your selected response again to clear it.</Text>}
        </>}
      </DividedSection>}

      {tournament.clubId && tournament.canRsvp && <ClubEventAttendance clubId={tournament.clubId} eventId={tournament.id} response={rsvp} refreshVersion={attendanceRefresh} />}

      {tournament.chessResultsUrl && <DividedSection>
        <Text variant="sectionLabel" style={{ marginBottom: 10 }}>Tournament progress</Text>
        <Text variant="body" tone="secondary" style={{ marginBottom: 12 }}>Players, standings, round pairings and results published by the organiser on Chess-Results.</Text>
        <Button label="View results & pairings" variant="secondary" onPress={() => navigation.navigate('TournamentResults', { tournamentId: tournament.id })} />
      </DividedSection>}

      {(tournament.description || tournament.imageUrl || tournament.sourceUrl) && (
        <DividedSection>
          {tournament.imageUrl && <Image source={{ uri: tournament.imageUrl }} resizeMode="contain" accessibilityLabel={tournament.name} style={{ width: '100%', height: 160, marginBottom: 12 }} />}
          {tournament.description && <Text variant="body" tone="secondary" selectable>{tournament.description}</Text>}
          {tournament.sourceUrl && <Button label="Official event page" onPress={() => openLink(tournament.sourceUrl!)} style={{ marginTop: 12 }} />}
        </DividedSection>
      )}

      {format.length > 0 && <DividedSection>
        <Text variant="sectionLabel" style={{ marginBottom: 6 }}>
          Format
        </Text>
        {format.map((row, index) => (
          <KeyValueRow key={row.label} label={row.label} value={row.value} isLast={index === format.length - 1} />
        ))}
      </DividedSection>}

      {tournament.sections.length > 0 && <TournamentSections sections={tournament.sections} />}

      {details.length > 0 && (
        <View style={{ marginTop: 22, paddingHorizontal: layout.screenGutter }}>
          <Text variant="sectionLabel" style={{ marginBottom: 6 }}>
            Good to know
          </Text>
          {details.map((row) => (
            <KeyValueRow key={row.label} label={row.label} value={row.value} />
          ))}
        </View>
      )}
    </Screen>
  );
}
