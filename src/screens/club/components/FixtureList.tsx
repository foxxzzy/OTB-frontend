import {ErrorState} from '@/components/ui/RequestFeedback';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { listFixtures } from '@/features/club/fixtureRepository';
import { useFocusedData } from '@/hooks/useFocusedData';
import { FixtureCard } from './FixtureCard';
import { Button } from '@/components/ui/Button';
import type {FixtureList as FixtureListData} from '@/features/club/fixtureTypes';
import {CalendarIcon} from '@/components/ui/icons';
import {CommunityEmpty} from './ClubCommunityCards';
import { groupManagementFixtures } from './fixtureManagementSummary';
import {useCurrentTime} from '@/hooks/useCurrentTime';
export function FixtureList({ clubId }: {
    clubId: string;
}) {
    const load = useCallback((signal?:AbortSignal) => listFixtures(clubId,signal), [clubId]);
    const { state, reload } = useFocusedData(load, 'Couldn’t load fixtures.');
    if (state.status === 'loading')
        return <LoadingState inset={false} variant="fixtures" />;
    if (state.status === 'error')
        return <ErrorState title="Couldn’t load fixtures" state={state} onRetry={reload}/>;
    return <FixtureListContent data={state.data} onChanged={reload}/>;
}

export function FixtureListContent({data,onChanged}:{data:FixtureListData;onChanged:()=>void}){
    const now=useCurrentTime();
    const [showPast,setShowPast]=useState(false);
    const {upcoming,past:other}=groupManagementFixtures(data.fixtures,now);
    return <View style={{ gap: 12 }}>
    <Text variant="pageTitle">Upcoming fixtures</Text>
    {!upcoming.length && <CommunityEmpty Icon={CalendarIcon} title="No upcoming fixtures" message="Your club’s scheduled matches will appear here."/>}
    {upcoming.map(f => <FixtureCard key={f.id} fixture={f} onChanged={onChanged} reply/>)}
    {!!other.length && <Button label={showPast?'Hide past fixtures':'Show past fixtures'} variant="link" style={{alignSelf:'flex-start'}} onPress={()=>setShowPast(!showPast)}/>}
    {showPast && other.map(f => <FixtureCard key={f.id} fixture={f} onChanged={onChanged}/>)}
  </View>;
}
