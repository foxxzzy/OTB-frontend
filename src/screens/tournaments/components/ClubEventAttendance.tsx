import {ErrorState} from '@/components/ui/RequestFeedback';
import {LoadingState} from '@/components/ui/LoadingState';
import { useCallback } from 'react';
import { DividedSection } from '@/components/layout/DividedSection';
import { Text } from '@/components/ui/Text';
import { getClubEventAttendance } from '@/features/club/clubRepository';
import { ClubPlayerListHeader, ClubPlayerRow } from '@/features/club/components/ClubPlayerRow';
import type { ClubRsvp } from '@/features/club/clubApiTypes';
import { useFocusedData } from '@/hooks/useFocusedData';
import { View } from 'react-native';
import { EventMembershipWarning } from '@/features/ecf/components/MembershipNotice';

/** Refresh attendance after an RSVP, and whenever this event regains focus. */
export function ClubEventAttendance({ clubId, eventId, response, refreshVersion = 0 }: { clubId: string; eventId: string; response: ClubRsvp | null; refreshVersion?: number }) {
  const load = useCallback(async (signal?:AbortSignal) => ({ attendance: await getClubEventAttendance(clubId, eventId,signal), response }), [clubId, eventId, response, refreshVersion]);
  const { state, reload } = useFocusedData(load, 'Couldn’t load attendance.',20_000);
  const ready = state.status === 'ready' && state.data.response === response;
  const data = state.status === 'ready' ? state.data.attendance : null;
  // A presentation group only: an at-risk Going RSVP keeps its commitment until withdrawal.
  const uncertain=(player:NonNullable<typeof data>['players'][number])=>!!data?.canManage && player.response==='going' && !!player.mayWithdraw;
  const going = data?.players.filter(player => player.response === 'going' && !uncertain(player)) ?? [];
  const maybe = data?.players.filter(player => player.response === 'maybe' || uncertain(player)) ?? [];
  const goingCount=Math.max(0,(data?.goingCount ?? 0)-(data?.players.filter(uncertain).length ?? 0));
  if (state.status === 'loading' || (state.status === 'ready' && !ready)) return <DividedSection><LoadingState inset={false} variant="members" label="Loading players"/></DividedSection>;
  if (state.status === 'error') return <DividedSection><ErrorState state={state} onRetry={reload}/></DividedSection>;
  if (!ready || !data) return null;
  if (!data.goingCount && !maybe.length && !data.withdrawn?.length) return null;
  return <>
    {(data.goingCount > 0 || maybe.length > 0) && <DividedSection>
      <Text variant="sectionLabel" style={{ marginBottom: 12 }}>Attendance</Text>
      <Text tone="warning" style={{marginBottom:12}}>{`${goingCount} going${maybe.length?` · ${maybe.length} maybe`:''}`}</Text>
      {!data.canViewPlayers ? <Text variant="body" tone="muted">Choose Going or Maybe to see players and their ratings.</Text> : <>
        {going.length > 0 && <>
          {maybe.length > 0 && <Text variant="sectionLabel" style={{marginBottom:12}}>Going</Text>}
          <ClubPlayerListHeader />
          {going.map(player => <View key={player.id}>
            <ClubPlayerRow name={player.name} ratings={player.ratings} accountId={player.id} />
            {data.canManage && <EventMembershipWarning warning={player.membershipWarning} dueDate={player.membership?.dueDate} />}
          </View>)}
        </>}
        {maybe.length > 0 && <View style={{marginTop:going.length?20:0}}>
          <Text variant="sectionLabel" style={{ marginBottom: 12 }}>Maybe</Text>
          <ClubPlayerListHeader />
          {maybe.map(player => <View key={player.id}>
            <ClubPlayerRow name={player.name} ratings={player.ratings} accountId={player.id} />
            {data.canManage && <EventMembershipWarning warning={player.membershipWarning} dueDate={player.membership?.dueDate} />}
          </View>)}
        </View>}
      </>}
    </DividedSection>}
    {data.canManage && !!data.withdrawn?.length && <DividedSection><Text variant="sectionLabel">Withdrawn</Text>{data.withdrawn.map(p=><Text key={p.id} tone="secondary" style={{marginTop:8}}>{p.name} · Withdrawn</Text>)}</DividedSection>}
  </>;
}
