import {sharedGameTitle,sharedGameSearchText} from '@/features/sharing/presentation';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useCallback,useState,type ReactNode} from 'react';
import {useNavigation} from '@react-navigation/native';
import {Pressable,View} from 'react-native';
import {Text} from '@/components/ui/Text';
import {TextField} from '@/components/ui/TextField';
import {LoadingState} from '@/components/ui/LoadingState';
import {Button} from '@/components/ui/Button';
import {Chevron} from '@/components/ui/Chevron';
import {CalendarIcon,ClubIcon,GamesIcon} from '@/components/ui/icons';
import type {ClubGame,ClubOverview} from '@/features/club/clubApiTypes';
import type {ClubTeam,LeagueFixture} from '@/features/club/fixtureTypes';
import {listClubShares} from '@/features/club/clubRepository';
import {listFixtures} from '@/features/club/fixtureRepository';
import {personalFixtureState,personalFixtureLabels} from '@/features/club/fixtureWorkflow';
import {isUpcomingClubEvent} from '@/features/club/clubEventDates';
import {useCurrentTime} from '@/hooks/useCurrentTime';
import {useFocusedData} from '@/hooks/useFocusedData';
import {formatOpeningName,lookupEco,normaliseEco} from '@/features/openings/openingLookup';
import {formatEventDates,formatStartTime} from '@/features/tournaments/formatTournament';
import {layout,useTheme} from '@/styles';
import {FixtureListContent} from './FixtureList';
import {fixtureWhen} from './FixtureCard';
import {groupManagementFixtures} from './fixtureManagementSummary';
import {CommunityCard,CommunityEmpty,ActivityRow} from './ClubCommunityCards';

type Tab='Home'|'Games'|'Fixtures'|'Members';
function openingName(game:ClubGame):string|null{
 const opening=lookupEco(game.eco?normaliseEco(game.eco):null);
 return opening?formatOpeningName(opening):null;
}
function SectionTitle({title,detail,action}:{title:string;detail?:string;action?:()=>void}){
 return <View style={{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8}}>
  <Text variant="pageTitle" style={{flexGrow:1}}>{title}</Text>
  {detail && <Text variant="caption" tone="muted">{detail}</Text>}
  {action && <Button label="View all" variant="link" size="small" onPress={action}/>}
 </View>;
}

export function ClubCommunity({overview,sharedFeedback}:{overview:ClubOverview;sharedFeedback?:ReactNode}){
 const now=useCurrentTime();
 const {colors}=useTheme();const navigation=useNavigation();
 const [tab,setTab]=useState<Tab>('Home');const [search,setSearch]=useState('');
 const id=overview.club.id;
 const overviewGames=sharedFeedback?[]:overview.games;
 const loadFixtures=useCallback((signal?:AbortSignal)=>listFixtures(id,signal),[id]);
 const {state:fixtureState,reload:reloadFixtures}=useFocusedData(loadFixtures,'Couldn’t load fixtures.',30_000);
 const fixtureData=fixtureState.status==='ready'?fixtureState.data:null;
 const captainedTeams=fixtureData?.teams.filter(t=>t.canCaptain) ?? [];
 const upcomingFixtures=fixtureData?groupManagementFixtures(fixtureData.fixtures,now).upcoming:[];
 const upcomingEvents=overview.events.filter(event=>isUpcomingClubEvent(event,new Date(now))).sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at));
 const members=overview.members.filter(m=>m.status==='approved');
 const filteredMembers=members.filter(m=>m.name.toLowerCase().includes(search.trim().toLowerCase()));
 const changeTab=(next:Tab)=>{setTab(next);setSearch('');};
 const gameCard=(game:ClubGame)=><Pressable key={game.shareId} accessibilityRole="button" accessibilityLabel={`View shared game: ${sharedGameTitle(game)}`}
  onPress={()=>navigation.navigate('SharedGame',{shareId:game.shareId,clubId:id})}
  style={({pressed})=>({paddingVertical:16,gap:10,opacity:pressed?0.7:1})}>
  <View style={{flexDirection:'row',gap:12,alignItems:'center'}}><GamesIcon color={colors.copper}/><Text variant="rowTitle" style={{flex:1}}>{sharedGameTitle(game)}</Text><Chevron/></View>
  <Text variant="caption" tone="muted">{game.result} · Moves {Math.ceil(game.startPly/2)}–{Math.ceil(game.endPly/2)}</Text>
 </Pressable>;
 const divider=<View style={{height:1,backgroundColor:colors.hairline}}/>;
 const fixtureFeedback=fixtureState.status==='loading'?<LoadingState inset={false} variant="fixtures" count={1}/>:fixtureState.status==='error'?<ErrorState state={fixtureState} onRetry={reloadFixtures}/>:null;
 const captain=<CaptainAccess teams={captainedTeams} fixtures={fixtureData?.fixtures ?? []}/>;
 return <View style={{paddingHorizontal:layout.screenGutter,marginTop:20,gap:20}}>
  <View accessibilityRole="tablist" style={{flexDirection:'row',borderBottomWidth:1,borderBottomColor:colors.hairline}}>
   {(['Home','Games','Fixtures','Members'] as Tab[]).map(item=><Pressable testID={`club-tab-${item.toLowerCase()}`} key={item} accessibilityRole="tab" accessibilityState={{selected:tab===item}} onPress={()=>changeTab(item)}
    style={{flex:1,minHeight:48,paddingVertical:12,alignItems:'center',justifyContent:'center',borderBottomWidth:tab===item?3:0,borderBottomColor:colors.copper}}>
    <Text variant="bodyStrong" tone={tab===item?'copper':'muted'}>{item}</Text>
   </Pressable>)}
  </View>
  {tab==='Home' && <>
   <SectionTitle title="Club activity"/>
   <CommunityCard style={{paddingVertical:0}}>
    <ActivityRow Icon={CalendarIcon} title="Upcoming club events" detail={upcomingEvents.length?`${upcomingEvents.length} upcoming · View all`:'No events scheduled'} onPress={()=>navigation.navigate('ClubEvents',{clubId:id})} last={fixtureState.status==='ready' && !upcomingEvents.length && !upcomingFixtures.length && !overviewGames.length}/>
    {upcomingEvents.slice(0,2).map(event=><Pressable key={event.id} accessibilityRole="button" onPress={()=>navigation.navigate('Tournament',{tournamentId:event.id})} style={{paddingVertical:12,gap:4}}>
     <Text variant="bodyStrong">{event.name} ›</Text><Text variant="caption" tone="muted">{formatEventDates(event.starts_at,null,event.timezone)} · {formatStartTime(event.starts_at,event.timezone)}</Text>
    </Pressable>)}
    {fixtureState.status==='ready' && upcomingFixtures.length>0 && <ActivityRow Icon={CalendarIcon} title="Club fixtures" detail={upcomingFixtures.length?`${upcomingFixtures.length} upcoming · View all`:undefined} onPress={()=>changeTab('Fixtures')}/>}
    {fixtureState.status!=='ready' && <View style={{paddingVertical:12,gap:6}}><Text variant="rowTitle">Club fixtures</Text>{fixtureState.status==='loading'?<LoadingState inset={false} variant="row" label="Loading fixtures" count={1}/>:<ErrorState state={fixtureState} onRetry={reloadFixtures}/>}</View>}
    {upcomingFixtures.slice(0,2).map(fixture=><Pressable key={fixture.id} accessibilityRole="button" onPress={()=>navigation.navigate('Fixture',{fixtureId:fixture.id})} style={{paddingVertical:12,gap:4}}>
     <Text variant="bodyStrong">{fixture.teamName} vs {fixture.opponent} ›</Text><Text variant="caption" tone="muted">{fixtureWhen(fixture)} · {fixture.is_home?'Home':'Away'}</Text><Text variant="caption" tone="accent">{personalFixtureLabels[personalFixtureState(fixture)]}</Text>
    </Pressable>)}
    {sharedFeedback}
    {overviewGames.length>0 && <ActivityRow Icon={GamesIcon} title="Shared games" detail={overviewGames.length?'See recent games from your club':undefined} onPress={()=>changeTab('Games')} last/>}
    {overviewGames.slice(0,2).map((game,index)=><View key={game.shareId}>{index>0 && divider}{gameCard(game)}</View>)}
   </CommunityCard>
   <SectionTitle title="Your club"/>
   <CommunityCard style={{paddingVertical:0}}><ActivityRow Icon={ClubIcon} title="Members" detail={`${overview.club.memberCount} club members · View all`} onPress={()=>changeTab('Members')} last/></CommunityCard>
   {captain}
  </>}
  {tab==='Games' && <ClubArchive key={`${id}:${search}`} clubId={id} clubName={overview.club.name} initialSearch={search} renderGame={gameCard}/>}
  {tab==='Fixtures' && <>
   <SectionTitle title="Club fixtures"/>
   {captain}
   {fixtureFeedback}
   {fixtureData && <FixtureListContent data={fixtureData} onChanged={reloadFixtures}/>}
  </>}
  {tab==='Members' && <>
   <SectionTitle title="Club members" detail={`${members.length} members`}/>
   <TextField size="compact" accessibilityLabel="Search members" placeholder="Search members" value={search} onChangeText={setSearch} returnKeyType="search"/>
   {filteredMembers.length>0?<CommunityCard style={{paddingVertical:0}}>{filteredMembers.map((member,index)=><View key={member.id}>
    {index>0 && divider}
    <Pressable accessibilityRole="button" accessibilityLabel={`View shared games by ${member.name}`} onPress={()=>{setSearch(member.name);setTab('Games');}}
     style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:12,paddingVertical:16,minHeight:80,opacity:pressed?0.65:1})}>
     <View style={{width:44,height:44,borderRadius:22,backgroundColor:colors.accentTint,alignItems:'center',justifyContent:'center'}}><Text tone="accent" variant="rowTitle">{member.name.trim().slice(0,1).toUpperCase()}</Text></View>
     <View style={{flex:1,minWidth:0,gap:5}}><Text variant="rowTitle">{member.name}</Text><Text variant="caption" tone="muted">{member.role==='owner'?'Owner':member.role==='admin'?'Admin':'Member'}</Text></View>
     {member.ratings?.standard!=null && <Text variant="caption" tone="secondary">{member.ratings.standard} ECF</Text>}<Chevron/>
    </Pressable>
   </View>)}</CommunityCard>:<CommunityEmpty Icon={ClubIcon} title={members.length?'No matching members':'No members available'} message={members.length?'Try a different name.':'Approved club members will appear here.'}/>}
  </>}
 </View>;
}

function CaptainAccess({teams,fixtures}:{teams:ClubTeam[];fixtures:LeagueFixture[]}){
 const navigation=useNavigation();const {colors}=useTheme();
 if(!teams.length)return null;
 const groups=groupManagementFixtures(fixtures.filter(f=>teams.some(t=>t.id===f.team_id)));
 const relevant=[...groups.upcoming,...groups.drafts.filter(f=>f.starts_at && Date.parse(f.starts_at)>Date.now())];
 const attention=relevant.filter(f=>f.captainStatus?.tone==='action').length;
 return <CommunityCard style={{gap:12}}>
  <View style={{flexDirection:'row',gap:10,alignItems:'center'}}><ClubIcon color={colors.copper} size={24}/><Text variant="rowTitle" style={{flex:1}}>Captain management</Text></View>
  <Text tone="secondary">{attention?`${attention} fixture${attention===1?' needs':'s need'} your attention.`:'Manage team fixtures, availability and lineups.'}</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
   <Button multiline label="Manage fixtures" size="small" variant="secondary" onPress={()=>navigation.navigate('Captain')}/>
  </View>
 </CommunityCard>;
}

function ClubArchive({clubId,clubName,initialSearch,renderGame}:{clubId:string;clubName:string;initialSearch:string;renderGame:(game:ClubGame)=>ReactNode}){
 const {colors}=useTheme();const navigation=useNavigation();const [search,setSearch]=useState(initialSearch);
 const load=useCallback(async(signal?:AbortSignal)=>{
  const games:ClubGame[]=[];
  for(let page=0;;page++){
   const rows=await listClubShares(clubId,page,signal);games.push(...rows.items);
   if(!rows.hasMore)return [...new Map(games.map(game=>[game.shareId,game])).values()];
  }
 },[clubId]);
 const {state,reload}=useFocusedData(load,'Couldn’t load club games.',30_000);
 const games=state.status==='ready'&&!state.refreshing&&!state.refreshError?state.data:null;
 const filtered=games?.filter(game=>`${sharedGameSearchText(game)} ${openingName(game) ?? ''}`.toLowerCase().includes(search.trim().toLowerCase())) ?? [];
 return <>
  <SectionTitle title="Shared games" detail={games?`${games.length} games`:undefined}/>
  <TextField size="compact" accessibilityLabel="Search shared games" placeholder="Search player or opening" value={search} onChangeText={setSearch} returnKeyType="search"/>
  {(state.status==='loading'||state.status==='ready'&&state.refreshing) && <LoadingState inset={false} variant="clubGames"/>}
  {(state.status==='error'||state.status==='ready'&&state.refreshError) && <ErrorState state={state} onRetry={reload}/>}
  {games && (filtered.length?<CommunityCard style={{paddingVertical:0}}>{filtered.map((game,index)=><View key={game.shareId}>{index>0 && <View style={{height:1,backgroundColor:colors.hairline}}/>}{renderGame(game)}</View>)}</CommunityCard>
   :<CommunityEmpty Icon={GamesIcon} title={games.length?'No matching games':'No shared games yet'} message={games.length?'Try a different player or opening.':`Games shared by ${clubName} members will appear here. Share a saved game from your library or record a new one.`}
    action={games.length?undefined:{label:'Share a game',onPress:()=>navigation.navigate('MainTabs',{screen:'Games'})}}/>)}
 </>;
}
