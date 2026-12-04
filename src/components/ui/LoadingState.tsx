import {View,type StyleProp,type ViewStyle} from 'react-native';
import {layout} from '@/styles';
import {Skeleton,SkeletonCard,SkeletonText} from './Skeleton';
import {SkeletonMotion} from './SkeletonMotion';
import {SkeletonList,SkeletonRow,ClubSelectorSkeleton,ClubHomeSkeleton,DashboardSkeleton} from './SkeletonLayouts';

export type LoadingVariant='notifications'|'list'|'events'|'games'|'members'|'card'|'row'|'form'|'detail'|'board'|'chart'|'profile'|'dashboard'|'formResults'|'gameRows'|'stats'|'actions'|'text'|'recordedGames'|'upcoming'|'clubHome'|'clubSelector'|'clubGames'|'fixtures'|'discoverEvents'|'recordedRows'|'formResultsCompact'|'savedPreview'|'captainDashboard'|'captainFixtures';
interface LoadingStateProps{variant?:LoadingVariant;count?:number;label?:string;style?:StyleProp<ViewStyle>;inset?:boolean;fill?:boolean;itemGap?:number}

/** Shapes mirror the content being fetched; no visible loading copy or spinners. */
export function LoadingState({variant='list',count,label='Loading content',style,inset=true,fill,itemGap}:LoadingStateProps={}){

 let content;
 switch(variant){
  case 'notifications':content=<View style={{gap:12}}>{Array.from({length:count ?? 5},(_,i)=><SkeletonCard key={i} style={{padding:16,gap:10}}><SkeletonText variant="bodyStrong" width="70%"/><SkeletonText width="90%"/><SkeletonText width="60%"/><SkeletonText variant="footnote" width={140}/><Skeleton width={80} height={26}/></SkeletonCard>)}</View>;break;
  case 'text':content=<SkeletonText variant="monoSmall" width="65%"/>;break;
  case 'row':content=<SkeletonRow/>;break;
  case 'discoverEvents':content=<View><SkeletonText variant="footnote" width={170} style={{marginTop:12,marginBottom:6}}/><SkeletonList variant="events" count={count} fill/></View>;break;
  case 'clubSelector':content=<ClubSelectorSkeleton/>;break;
  case 'clubHome':content=<ClubHomeSkeleton/>;break;
  case 'savedPreview':content=<View><View style={{minHeight:44,paddingBottom:8,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><SkeletonText variant="sectionLabel" width={130}/><SkeletonText variant="bodyStrong" width={80}/></View><SkeletonList variant="recordedRows" count={count ?? 3}/></View>;break;
  case 'captainDashboard':content=<View style={{gap:16}}><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}}><SkeletonText variant="screenTitle" width="50%"/><Skeleton width={110} height={44}/></View><SkeletonList variant="captainFixtures" fill itemGap={16}/></View>;break;
  case 'actions':content=<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}><Skeleton width={110} height={44}/><Skeleton width={110} height={44}/></View>;break;
  case 'formResults':
  case 'formResultsCompact':content=<View><SkeletonText variant="sectionLabel" width={140}/><View style={{flexDirection:'row',gap:variant==='formResults'?6:5,marginTop:12}}>{Array.from({length:8},(_,i)=><Skeleton key={i} width={variant==='formResultsCompact'?30:undefined} height={variant==='formResultsCompact'?30:40} style={{flex:variant==='formResults'?1:undefined,minWidth:0}}/>)}</View>{variant==='formResultsCompact' && <SkeletonText width={170} style={{marginTop:12}}/>}</View>;break;
  case 'stats':content=<><Skeleton width="42%" height={18}/><View style={{flexDirection:'row',gap:16}}>{Array.from({length:4},(_,i)=><View key={i} style={{flex:1,gap:8}}><Skeleton height={30}/><Skeleton height={12}/></View>)}</View></>;break;
  case 'profile':content=<><SkeletonRow/><Skeleton width="55%"/><Skeleton width="38%"/></>;break;
  case 'card':content=<SkeletonCard style={{padding:12}}><View style={{flexDirection:'row',alignItems:'center',gap:12}}><Skeleton width={26} height={26}/><View style={{flex:1,gap:5}}><SkeletonText variant="bodyStrong"/><SkeletonText width="75%"/></View></View></SkeletonCard>;break;
  case 'form':content=<>{Array.from({length:count ?? 5},(_,i)=><View key={i} style={{gap:8}}><Skeleton width={i%2?110:150} height={12}/><Skeleton height={48}/></View>)}<Skeleton height={50}/></>;break;
  case 'detail':content=<><Skeleton width="78%" height={28}/><Skeleton width="62%"/><Skeleton width="48%"/><SkeletonCard><Skeleton width="40%" height={18}/><Skeleton/><Skeleton width="75%"/><Skeleton height={44}/></SkeletonCard><Skeleton width="35%" height={20}/><SkeletonRow/></>;break;
  case 'board':content=<><View style={{width:'100%',aspectRatio:1,flexDirection:'row',flexWrap:'wrap'}}>{Array.from({length:64},(_,i)=><Skeleton key={i} width="12.5%" style={{height:'12.5%',borderRadius:0,opacity:(Math.floor(i/8)+i)%2?0.4:1}}/>)}</View><Skeleton height={44}/><Skeleton width="70%" height={18}/><SkeletonCard><Skeleton/><Skeleton width="65%"/></SkeletonCard></>;break;
  case 'chart':content=<View><View style={{flexDirection:'row',justifyContent:'space-between',gap:16}}><Skeleton width={100} height={38}/><Skeleton width={150} height={28}/></View><SkeletonText variant="footnote" width={155} style={{marginTop:6}}/><Skeleton height={92} style={{marginTop:14}}/><View style={{flexDirection:'row',justifyContent:'space-between',marginTop:6}}><SkeletonText variant="monoMicro" width={66}/><SkeletonText variant="monoMicro" width={66}/></View></View>;break;
  case 'dashboard':content=<DashboardSkeleton/>;break;
  default:content=<SkeletonList variant={variant==='list'?'games':variant} count={count} itemGap={itemGap} fill={fill ?? (count===undefined && ['games','recordedGames','events','upcoming','clubGames','fixtures','captainFixtures'].includes(variant))}/>;
 }
 return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityState={{busy:true}} pointerEvents="none" style={[{paddingHorizontal:inset?layout.screenGutter:0},style]}>
  <SkeletonMotion><View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{gap:14}}>{content}</View></SkeletonMotion>
 </View>;
}
