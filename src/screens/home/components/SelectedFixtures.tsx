import {ErrorState} from '@/components/ui/RequestFeedback';
import {LoadingState} from '@/components/ui/LoadingState';
import { View } from 'react-native';
import {useState,type ReactNode} from 'react';
import { listMyFixtures } from '@/features/club/fixtureRepository';
import { useFocusedData } from '@/hooks/useFocusedData';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { layout } from '@/styles';
import { FixtureCard } from '@/screens/club/components/FixtureCard';
import { NextEventSection } from './NextEventSection';
import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {canReplyToFixtureAvailability,personalFixtureState} from '@/features/club/fixtureWorkflow';
import {useCurrentTime} from '@/hooks/useCurrentTime';

export function partitionHomeFixtures(fixtures:LeagueFixture[]) {
  return {
    attention:fixtures.filter(f=>personalFixtureState(f)==='confirmation_requested'),
    invitations:fixtures.filter(f=>canReplyToFixtureAvailability(f) && personalFixtureState(f)==='availability_requested'),
    upcoming:fixtures.filter(f=>['confirmed','available','conditional','provisional'].includes(personalFixtureState(f))),
  };
}
export function SelectedFixtures({children}:{children?:ReactNode} = {}) {
    useCurrentTime();
    const [eventsVersion,setEventsVersion]=useState(0);
    const { state, reload } = useFocusedData(listMyFixtures, 'Couldn’t load your team selections.',30_000);
    const changed=()=>{void reload();setEventsVersion(v=>v+1);};
    const groups=partitionHomeFixtures(state.status==='ready'?state.data:[]);
    const requests=groups.attention.length || groups.invitations.length ? <View style={{paddingHorizontal:layout.screenGutter,gap:12,marginBottom:12}}>
    {groups.attention.map(f => <FixtureCard key={f.id} fixture={f} reply onChanged={changed}/>)}
    {groups.invitations.map(f=><FixtureCard key={f.id} fixture={f} reply onChanged={changed}/>)}
    </View> : null;
    const status=state.status==='loading'?<LoadingState variant="fixtures" label="Loading fixture requests" count={1} style={{paddingHorizontal:layout.screenGutter}}/>
      :state.status==='error'?<ErrorState state={state} onRetry={reload}/>:requests;
    return <NextEventSection fixtures={groups.upcoming} refreshVersion={eventsVersion}>{status || children || null}</NextEventSection>;
}
