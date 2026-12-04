import {ClubReportsScreen} from '@/screens/club/ClubReportsScreen';
import {requestScreenLayout} from '@/components/ui/RequestFeedback';
import {ErrorState} from '@/components/ui/RequestFeedback';
import { useCallback, useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BottomTabBar } from '@/components/layout/BottomTabBar';
import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/ui/LoadingState';
import { HomeIcon, CalendarIcon, ClubIcon, EventsIcon, MoreIcon } from '@/components/ui/icons';
import { listClubs } from '@/features/club/clubRepository';
import { listFixtures } from '@/features/club/fixtureRepository';
import { useWorkspace } from '@/features/club/WorkspaceProvider';
import { canManageClub } from '@/features/club/workspaceState';
import { useFocusedData } from '@/hooks/useFocusedData';
import { useTheme } from '@/styles';
import { ClubScreen } from '@/screens/club/ClubScreen';
import { ClubFixturesScreen } from '@/screens/club/ClubFixturesScreen';
import { FixtureScreen } from '@/screens/club/FixtureScreen';
import {FixtureEditScreen} from '@/screens/club/FixtureEditScreen';
import {FixtureInvitationsScreen} from '@/screens/club/FixtureInvitationsScreen';
import {FixtureLineupScreen} from '@/screens/club/FixtureLineupScreen';
import {TeamsScreen} from '@/screens/club/TeamsScreen';
import {TeamDetailsScreen} from '@/screens/club/TeamDetailsScreen';
import {ClubEventSeriesScreen} from '@/screens/club/ClubEventSeriesScreen';
import {ClubEventEditScreen} from '@/screens/club/ClubEventEditScreen';
import { MembersScreen } from '@/screens/club/MembersScreen';
import { ClubMembershipsScreen } from '@/screens/club/ClubMembershipsScreen';
import { ClubEventsScreen } from '@/screens/club/ClubEventsScreen';
import { ClubGamesScreen } from '@/screens/club/ClubGamesScreen';
import {SharedGameScreen} from '@/screens/club/SharedGameScreen';
import {ClubRecordsScreen,ClubRecordScreen} from '@/screens/club/ClubRecordsScreen';
import { TournamentScreen } from '@/screens/tournaments/TournamentScreen';
import { TournamentResultsScreen } from '@/screens/tournaments/TournamentResultsScreen';
import { ManagementHome } from '@/screens/club/management/ManagementHome';
import { ManagementHeader } from '@/screens/club/management/ManagementHeader';
import { ClubManagementContext, useManagedClub } from '@/screens/club/management/ClubManagementContext';
import type { ManagementTabParamList, RootStackParamList, RootScreenProps } from './routes';

const Tab = createBottomTabNavigator<ManagementTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();
export const MANAGEMENT_TABS = [
  {key:'ManagementHome',label:'Home',Icon:HomeIcon},
  {key:'ManagementFixtures',label:'Fixtures',Icon:CalendarIcon},
  {key:'ManagementMembers',label:'Members',Icon:ClubIcon},
  {key:'ManagementEvents',label:'Events',Icon:EventsIcon},
  {key:'ManagementMore',label:'More',Icon:MoreIcon},
];

function ManagementBar({state,navigation}:BottomTabBarProps) {
  return <BottomTabBar items={MANAGEMENT_TABS} activeKey={state.routes[state.index].name} onSelect={key=>{
    const route=state.routes.find(r=>r.name===key);
    if(!route)return;
    const event=navigation.emit({type:'tabPress',target:route.key,canPreventDefault:true});
    if(!event.defaultPrevented) navigation.navigate(route.name,route.params);
  }}/>;
}
function FixturesRoot(props:RootScreenProps<'ClubFixtures'>) {return <ClubFixturesScreen {...props} header={<ManagementHeader/>}/>;}
function MembersRoot(props:RootScreenProps<'Members'>) {
  const {club}=useManagedClub();
  return <MembersScreen {...props} management={canManageClub(club)} header={<ManagementHeader/>}/>;
}
function EventsRoot(props:RootScreenProps<'ClubEvents'>) {return <ClubEventsScreen {...props} header={<ManagementHeader/>}/>;}
function MoreRoot() {
  const {reloadClubs}=useManagedClub();
  return <ClubScreen workspace toolsOnly header={<ManagementHeader/>} onClubsChanged={reloadClubs}/>;
}

function FixturesStack() {
  const {club}=useManagedClub();
  return <Stack.Navigator screenLayout={requestScreenLayout} screenOptions={{headerShown:false}}>
    <Stack.Screen name="ClubFixtures" component={FixturesRoot} initialParams={{clubId:club.id}}/>
    <Stack.Screen name="Fixture" component={FixtureScreen}/>
    <Stack.Screen name="FixtureEdit" component={FixtureEditScreen}/>
    <Stack.Screen name="FixtureInvitations" component={FixtureInvitationsScreen}/>
    <Stack.Screen name="FixtureLineup" component={FixtureLineupScreen}/>
    <Stack.Screen name="Teams" component={TeamsScreen}/>
    <Stack.Screen name="TeamDetails" component={TeamDetailsScreen}/>
  </Stack.Navigator>;
}
function MembersStack() {
  const {club}=useManagedClub();
  return <Stack.Navigator screenLayout={requestScreenLayout} screenOptions={{headerShown:false}}>
    <Stack.Screen name="Members" component={MembersRoot} initialParams={{clubId:club.id}}/>
    <Stack.Screen name="ClubMemberships" component={ClubMembershipsScreen}/>
  </Stack.Navigator>;
}
function EventsStack() {
  const {club}=useManagedClub();
  return <Stack.Navigator screenLayout={requestScreenLayout} screenOptions={{headerShown:false}}>
    <Stack.Screen name="ClubEvents" component={EventsRoot} initialParams={{clubId:club.id}}/>
    <Stack.Screen name="Tournament" component={TournamentScreen}/>
    <Stack.Screen name="ClubEventSeries" component={ClubEventSeriesScreen}/>
    <Stack.Screen name="ClubEventEdit" component={ClubEventEditScreen}/>
    <Stack.Screen name="TournamentResults" component={TournamentResultsScreen}/>
    <Stack.Screen name="Members" component={MembersRoot}/>
  </Stack.Navigator>;
}
function MoreStack() {
  return <Stack.Navigator screenLayout={requestScreenLayout} screenOptions={{headerShown:false}}>
    <Stack.Screen name="ClubManagementTools" component={MoreRoot}/>
    <Stack.Screen name="ClubGames" component={ClubGamesScreen}/>
    <Stack.Screen name="SharedGame" component={SharedGameScreen}/>
    <Stack.Screen name="ClubReports" component={ClubReportsScreen}/>
    <Stack.Screen name="Fixture" component={FixtureScreen}/>
    <Stack.Screen name="Tournament" component={TournamentScreen}/>
    <Stack.Screen name="ClubRecords" component={ClubRecordsScreen}/>
    <Stack.Screen name="ClubRecord" component={ClubRecordScreen}/>
    <Stack.Screen name="Members" component={MembersRoot}/>
  </Stack.Navigator>;
}

export function ManagementTabs() {
  const {clubId,selectClub}=useWorkspace();
  const navigation=useNavigation();
  const {colors}=useTheme();
  const load=useCallback(async(signal?:AbortSignal)=>{
    const clubs=await listClubs(signal);
    const candidates=await Promise.all(clubs.filter(c=>c.status==='approved').map(async club=>
      canManageClub(club) || (await listFixtures(club.id,signal)).teams.some(t=>t.canManage) ? club : null));
    return candidates.filter((club):club is NonNullable<typeof club>=>!!club);
  },[]);
  const {state,reload}=useFocusedData(load,'Couldn’t load clubs you manage.');
  const choices=state.status==='ready'?state.data:[];
  const club=choices.find(c=>c.id===clubId) ?? choices[0];
  useEffect(()=>{if(club && club.id!==clubId)selectClub(club.id);},[club?.id,clubId,selectClub]);
  if(state.status==='loading')return <Screen><LoadingState variant="dashboard"/><Button label="Settings" variant="secondary" onPress={()=>navigation.navigate('Settings')}/></Screen>;
  if(state.status==='error')return <Screen><ErrorState title="Couldn’t load club management" state={state} onRetry={reload}/>
    <Button label="Settings" variant="secondary" onPress={()=>navigation.navigate('Settings')}/></Screen>;
  if(!club)return <ClubScreen workspace/>;
  return <ClubManagementContext.Provider value={{club,choices,reloadClubs:reload}}>
    <View style={{flex:1,backgroundColor:colors.background}}>
      <Tab.Navigator screenLayout={requestScreenLayout} key={club.id} screenOptions={{headerShown:false}} tabBar={props=><ManagementBar {...props}/>}>
        <Tab.Group navigationKey={club.id}>
        <Tab.Screen name="ManagementHome" component={ManagementHome}/>
        <Tab.Screen name="ManagementFixtures" component={FixturesStack}/>
        <Tab.Screen name="ManagementMembers" component={MembersStack}/>
        <Tab.Screen name="ManagementEvents" component={EventsStack}/>
        <Tab.Screen name="ManagementMore" component={MoreStack}/>
        </Tab.Group>
      </Tab.Navigator>
    </View>
  </ClubManagementContext.Provider>;
}
