import {ErrorState} from '@/components/ui/RequestFeedback';
import { useCallback,useEffect } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { RootScreenProps } from '@/app/navigation/routes';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { MembershipNotice } from '@/features/ecf/components/MembershipNotice';
import { getEcfMembershipState, isEcfMembershipStale, ukCalendarDate } from '@/features/ecf/membership';
import { getExpiringClubMemberships } from '@/features/club/clubRepository';
import { useWorkspace } from '@/features/club/WorkspaceProvider';
import { useFocusedData } from '@/hooks/useFocusedData';
import { formatShortDate } from '@/utils/formatDate';
import { layout } from '@/styles';

export function ClubMembershipsScreen({ route }: RootScreenProps<'ClubMemberships'>) {
  const navigation = useNavigation();
  const { mode } = useWorkspace();
  const threeMonths = route.params.window !== 'urgent';
  const load = useCallback(async (signal?:AbortSignal) => {
    if(mode !== 'club') return null;
    return getExpiringClubMemberships(route.params.clubId,threeMonths?'three-months':'urgent',signal);
  }, [route.params.clubId, mode,threeMonths]);
  const { state, reload } = useFocusedData(load, 'Couldn’t load ECF memberships.');
  const data = state.status === 'ready' ? state.data : null;
  useEffect(()=>{
    if(!data?.refreshing)return;
    const started=Date.now();
    const timer=setInterval(()=>{if(Date.now()-started>120_000)clearInterval(timer);else void reload();},3_000);
    return ()=>clearInterval(timer);
  },[data?.refreshing,reload]);
  const groups = data ? [
    ...(threeMonths ? [{title:'Expiring within 3 months',members:data.members.filter(m=>getEcfMembershipState(m.membership?.dueDate,data.asOf)!=='expired')}] : [
    { title: 'Expiring in the next 6 weeks', members: data.members.filter(member => getEcfMembershipState(member.membership?.dueDate, data.asOf) === 'urgent') },
    ]),
    { title: 'Already expired', members: data.members.filter(member => getEcfMembershipState(member.membership?.dueDate, data.asOf) === 'expired') },
    ...(data.unavailableMembers?.length?[{title:'Membership information unavailable',members:data.unavailableMembers}]:[]),
  ] : [];
  return <Screen header={<ScreenHeader backLabel="Club" />} onRefresh={() => { void reload(); }}>
    <View style={{ paddingHorizontal: layout.screenGutter, gap: 8 }}>
      <Text variant="pageTitle">Expiring ECF</Text>
      <Text variant="body" tone="secondary">Keep track of members who need to renew their ECF membership.</Text>
      {mode==='club' && <Button multiline label={threeMonths?'Show urgent and expired memberships':'Show expiries within 3 months'} variant="secondary"
        onPress={()=>navigation.setParams({window:threeMonths?'urgent':'three-months'})}/>}
    </View>
    {mode !== 'club' ? <EmptyState title="Club management only" message="Switch to Club management in Settings to review memberships." /> : <>
      {state.status === 'loading' && <LoadingState variant="members" />}
      {state.status === 'error' && <ErrorState title="Couldn’t load memberships" state={state} onRetry={reload}/>}
      {data && <>
        <Text variant="caption" tone="muted" style={{ padding: layout.screenGutter }}>Expiry dates before {formatShortDate(data.beforeDate)} · UK dates</Text>
        {data.refreshing && <Text tone="secondary" style={{paddingHorizontal:layout.screenGutter,marginBottom:12}}>Checking ECF membership information in the background…</Text>}
        {!!data.staleCount && <Text tone="warning" style={{paddingHorizontal:layout.screenGutter,marginBottom:12}}>{data.staleCount} members have information that needs a fresh ECF check. Cached dates below may be out of date.</Text>}
        {groups.map(group => <View key={group.title} style={{ paddingHorizontal: layout.screenGutter, marginBottom: 24, gap: 12 }}>
          <Text variant="sectionLabel">{group.title} · {group.members.length}</Text>
          {!group.members.length && <Text variant="caption" tone="muted">No members in this group.</Text>}
          {group.members.map(member => <View key={member.id} style={{ gap: 8, marginTop: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Text variant="rowTitle" style={{ flex: 1 }}>{member.name}</Text>
              <Text variant="caption" tone="muted">{member.ecfCode ? `ECF ${member.ecfCode}` : 'ECF not linked'}</Text>
            </View>
            <MembershipNotice membership={member.membership} today={data.asOf} />
            {isEcfMembershipStale(member.membership?.checkedAt) && <Text variant="caption" tone="warning">{member.membership?.checkedAt?'Cached information · over a day old':'ECF membership has not been checked yet'}</Text>}
            {member.membership?.checkedAt && <Text variant="caption" tone="muted">Last checked {formatShortDate(ukCalendarDate(new Date(member.membership.checkedAt)))}</Text>}
          </View>)}
        </View>)}
        {data.unknownCount > 0 && <Text variant="caption" tone="muted" style={{ paddingHorizontal: layout.screenGutter }}>
          {data.unknownCount} member{data.unknownCount === 1 ? ' has' : 's have'} no available ECF expiry date.
        </Text>}
      </>}
    </>}
  </Screen>;
}
