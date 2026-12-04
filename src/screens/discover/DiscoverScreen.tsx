import {ErrorState} from '@/components/ui/RequestFeedback';
import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { Chip } from '@/components/ui/Chip';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import { TournamentListItem } from '@/features/tournaments/components/TournamentListItem';
import {
  filterTournaments,
  getTournamentDateFilters,
  TOURNAMENT_QUICK_FILTERS,
  type TournamentQuickFilter,
} from '@/features/tournaments/filterTournaments';
import {listPersonalEvents} from '@/features/tournaments/personalEventRepository';
import { listMyPlans, listUpcomingTournaments, setMyPlan } from '@/features/tournaments/tournamentRepository';
import { NO_PLAN, type Tournament, type TournamentPlan } from '@/features/tournaments/tournamentTypes';
import { useFocusedData } from '@/hooks/useFocusedData';
import { layout } from '@/styles';
import { pluralize } from '@/utils/pluralize';

// Upcoming events from the `events` table (imported from the ECF Calendar by
// the BFF), with the user's saved / going marks. Distance and a map need the
// device's location and arrive later.
export function DiscoverScreen() {
  const navigation = useNavigation();
  const toast = useToast();
  const [overrides, setOverrides] = useState<Map<string, TournamentPlan>>(new Map());
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const pending = useRef(new Set<string>());
  const [quickFilter, setQuickFilter] = useState<TournamentQuickFilter>('All');
  const [myEventsOnly, setMyEventsOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [dateFilterId, setDateFilterId] = useState('upcoming');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const publicEvents=useFocusedData(listUpcomingTournaments,'We couldn’t load events.');
  const personalEvents=useFocusedData(listPersonalEvents,'We couldn’t load your events.');
  const savedPlans=useFocusedData(listMyPlans,'We couldn’t load your saved events.');
  const requests=[publicEvents,personalEvents,savedPlans];
  const tournaments=useMemo(()=>[...new Map([...(publicEvents.state.status==='ready'?publicEvents.state.data:[]),...(personalEvents.state.status==='ready'?personalEvents.state.data:[])].map(event=>[event.id,event])).values()],[publicEvents.state,personalEvents.state]);
  const complete=requests.every(request=>request.state.status==='ready');
  const loading=requests.some(request=>request.state.status==='loading');
  useEffect(() => { if (savedPlans.state.status === 'ready' && !savedPlans.state.refreshing && !savedPlans.state.refreshError) setOverrides(new Map()); }, [savedPlans.state]);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const dateFilters = useMemo(() => getTournamentDateFilters(now), [now]);
  const dateFilter = dateFilters.find((filter) => filter.id === dateFilterId) ?? dateFilters[0];
  const activeCount = Number(quickFilter !== 'All') + Number(dateFilter.id !== 'upcoming') + Number(myEventsOnly);
  const clearFilters = () => { setQuickFilter('All'); setDateFilterId('upcoming'); setMyEventsOnly(false); };

  const plans = useMemo(() => {
    const merged = new Map(savedPlans.state.status === 'ready' ? savedPlans.state.data : []);
    overrides.forEach((plan, id) => merged.set(id, plan));
    return merged;
  }, [savedPlans.state, overrides]);
  const results = useMemo(
    () => filterTournaments(tournaments, plans, quickFilter, query, dateFilter, now, myEventsOnly),
    [tournaments, plans, quickFilter, query, dateFilter, now, myEventsOnly],
  );
  const toggleSave = async (tournament: Tournament) => {
    if (pending.current.has(tournament.id) || savedPlans.state.status!=='ready' || savedPlans.state.refreshError) return;
    pending.current.add(tournament.id);
    setSaving(new Set(pending.current));
    const previous = plans.get(tournament.id) ?? NO_PLAN;
    const next = { ...previous, saved: !previous.saved };
    setOverrides(current => new Map(current).set(tournament.id, next));
    try { await setMyPlan(tournament.id, next); }
    catch (error) {
      setOverrides(current => new Map(current).set(tournament.id, previous));
      toast(getErrorMessage(error, 'We couldn’t update this event.'));
    } finally { pending.current.delete(tournament.id); setSaving(new Set(pending.current)); }
  };
  const openTournament = useCallback(
    (tournament: Tournament) => navigation.navigate('Tournament', { tournamentId: tournament.id }),
    [navigation],
  );
  const hasNoEvents = complete && tournaments.length === 0;

  return (
    <Screen bottomSpacing={96}>
      <View style={{ paddingHorizontal: layout.screenGutter }}>
        <Text variant="screenTitle" accessibilityRole="header">
          Find your next tournament
        </Text>
        <Text variant="caption" tone="muted" style={{ marginTop: 5 }}>
          Upcoming events
        </Text>
      </View>

      <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 16 }}>
        <TextField size="compact" placeholder="Search events or venues" value={query} onChangeText={setQuery} returnKeyType="search" />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: layout.screenGutter, paddingTop: 10, paddingBottom: 6 }}>
        <Text variant="caption" tone="muted" style={{ flex: 1 }}>{[dateFilter.label, quickFilter !== 'All' ? quickFilter : null, myEventsOnly ? 'My events' : null].filter(Boolean).join(' · ')}</Text>
        <Button label={activeCount ? `Filters (${activeCount})` : 'Filters'} variant={activeCount ? 'primary' : 'secondary'} size="small"
          accessibilityLabel={activeCount ? `Open filters, ${activeCount} active` : 'Open filters'}
          onPress={() => { Keyboard.dismiss(); setFiltersOpen(true); }} />
      </View>

      {loading && !tournaments.length && <LoadingState variant="discoverEvents" style={{paddingHorizontal:layout.screenGutter}} />}
      {requests.map((request,index)=>request.state.status==='error'?<ErrorState key={index} state={request.state} onRetry={request.reload}/>:null)}
      {hasNoEvents && (
        <EmptyState title="No upcoming events" message="There are no published events in the current date range. Check back soon." />
      )}
      {tournaments.length>0 && (
        <>
          <Text variant="footnote" tone="muted" style={{ paddingHorizontal: layout.screenGutter, paddingTop: 12, paddingBottom: 6 }}>
            Upcoming tournaments · {pluralize(results.length, 'event')}
          </Text>
          {results.map((tournament) => (
            <TournamentListItem key={tournament.id} tournament={tournament} plan={plans.get(tournament.id)} onPress={openTournament} onSave={savedPlans.state.status==='ready' && !savedPlans.state.refreshError?toggleSave:undefined} saving={saving.has(tournament.id)} />
          ))}
          {results.length === 0 && complete && (
            <EmptyState
              title="Nothing matches"
              message={quickFilter === 'Saved' ? 'Save an event or mark it as going to find it here.' : 'Try another filter or search.'}
              action={{
                label: 'Show all events',
                onPress: () => {
                  setMyEventsOnly(false);
                  setQuickFilter('All');
                  setQuery('');
                  setDateFilterId('upcoming');
                },
              }}
            />
          )}
        </>
      )}
      {filtersOpen && <BottomSheet visible title="Filter events" onClose={() => setFiltersOpen(false)}
        headerAction={<Button label="Reset" variant="link" size="small" onPress={clearFilters} />}>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingTop: 16, paddingBottom: 20, gap: 22 }}>
          <View style={{ gap: 10 }}>
            <Text variant="bodyStrong">When</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {dateFilters.map(filter => <Chip key={filter.id} label={filter.label} selected={filter.id === dateFilter.id} onPress={() => setDateFilterId(filter.id)} />)}
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <Text variant="bodyStrong">Your events</Text>
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
              <Chip label="All events" selected={!myEventsOnly} onPress={()=>setMyEventsOnly(false)}/>
              <Chip label="My events" selected={myEventsOnly} onPress={()=>setMyEventsOnly(true)}/>
            </View>
            <Text variant="bodyStrong">Event preference</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {TOURNAMENT_QUICK_FILTERS.map(filter => <Chip key={filter} label={filter === 'All' ? 'All events' : filter} selected={filter === quickFilter} onPress={() => setQuickFilter(filter)} />)}
            </View>
          </View>
        </ScrollView>
        <Button label={complete ? `Show ${pluralize(results.length, 'event')}` : 'Done'} onPress={() => setFiltersOpen(false)} />
      </BottomSheet>}
    </Screen>
  );
}
