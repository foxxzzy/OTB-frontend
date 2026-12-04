import {View,useWindowDimensions} from 'react-native';
import {listCard,useTheme} from '@/styles';
import {Skeleton,SkeletonCard,SkeletonText} from './Skeleton';

export type SkeletonListKind='events'|'upcoming'|'games'|'recordedGames'|'members'|'gameRows'|'clubGames'|'fixtures'|'recordedRows'|'captainFixtures';
/** One extra row keeps the viewport covered after headers, rotation and font scaling. */
export function skeletonRowCount(height:number,rowHeight:number,fontScale:number,count?:number,fill=false){
 return count ?? (fill?Math.ceil(height/(rowHeight*Math.max(fontScale,1)))+1:3);
}
function DateTile(){
 const {fontScale}=useWindowDimensions();const {colors}=useTheme();
 return <View style={{minWidth:listCard.dateWidth,width:Math.max(listCard.dateWidth,Math.round(24*fontScale*1.2+16)),borderRadius:listCard.dateRadius,backgroundColor:colors.copperTint,paddingVertical:listCard.datePaddingVertical,paddingHorizontal:8,alignItems:'center',justifyContent:'center'}}>
  <View style={{height:14*fontScale,justifyContent:'center'}}><Skeleton width={27} height={11*fontScale}/></View>
  <View style={{height:26.4*fontScale,marginTop:3,justifyContent:'center'}}><Skeleton width={28} height={24*fontScale}/></View>
  <View style={{height:15*fontScale,marginTop:3,justifyContent:'center'}}><Skeleton width={25} height={11*fontScale}/></View>
 </View>;
}
function EventCard({compact=false}:{compact?:boolean}){
 return <SkeletonCard style={{padding:0}}>
  <View style={{flexDirection:'row',alignItems:'stretch'}}>
   <View style={{flex:1,minWidth:0,flexDirection:'row',gap:listCard.eventGap,padding:listCard.eventPadding}}>
   <DateTile/>
   <View style={{flex:1,minWidth:0,gap:compact?5:7,paddingVertical:compact?6:2}}>
    <SkeletonText variant="rowTitle" width="90%"/>
    <SkeletonText width="75%"/>
    {!compact && <View style={{flexDirection:'row',flexWrap:'wrap',gap:5}}><Skeleton width={62} height={21}/><Skeleton width={76} height={21}/></View>}
   </View>
   </View>
   {!compact && <View style={{width:listCard.eventSaveWidth,paddingTop:16,alignItems:'center'}}><Skeleton width={18} height={22}/></View>}
  </View>
 </SkeletonCard>;
}
function OfficialGame(){
 return <SkeletonCard style={{padding:listCard.gamePadding}}><View style={{gap:6}}>
  <View style={{flexDirection:'row',gap:12}}><View style={{flex:1}}><SkeletonText variant="rowTitle" width="85%"/></View><SkeletonText variant="body" width={42}/></View>
  <SkeletonText width="70%"/><SkeletonText width="65%"/><SkeletonText width="58%"/>
 </View></SkeletonCard>;
}
function RecordedGame({contained=false}:{contained?:boolean}){
 const {colors}=useTheme();
 const content=
  <View style={{flexDirection:'row',gap:12,alignItems:'center'}}>
   <View><Skeleton width={36} height={36} round/><Skeleton width={13} height={13} round style={{position:'absolute',right:-3,bottom:-3}}/></View>
   <View style={{flex:1,minWidth:0}}><SkeletonText variant="rowTitle" width="85%"/><SkeletonText variant="footnote" width="80%" style={{marginTop:2}}/><SkeletonText variant="footnote" width="70%" style={{marginTop:1}}/>{!contained && <SkeletonText width="85%" style={{marginTop:6}}/>}</View>
   <View style={{alignItems:'flex-end',gap:5}}><Skeleton width={30} height={18}/><SkeletonText variant="caption" width={34}/></View>
  </View>;
 return contained?<View style={{paddingVertical:listCard.recordedPaddingVertical,borderBottomWidth:1,borderColor:colors.hairlineFaint}}>{content}</View>:<SkeletonCard style={{paddingHorizontal:listCard.gamePadding,paddingVertical:listCard.recordedPaddingVertical}}>{content}</SkeletonCard>;
}
export function SkeletonRow({large=false}:{large?:boolean}){
 return <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
  <Skeleton width={large?46:42} height={large?46:42} round={!large}/>
  <View style={{flex:1,minWidth:0,gap:5}}><SkeletonText variant="rowTitle"/><SkeletonText width="62%"/></View>
 </View>;
}
export function SkeletonList({variant,count,fill=false,itemGap}:{variant:SkeletonListKind;count?:number;fill?:boolean;itemGap?:number}){
 const {height,fontScale}=useWindowDimensions();
 const event=variant==='events'||variant==='upcoming';
 const length=skeletonRowCount(height,event?120:variant==='fixtures'||variant==='captainFixtures'?220:variant==='games'?128:112,fontScale,count,fill);
 if(variant==='gameRows')return <View>{Array.from({length},(_,i)=><RecentRatedGame key={i} divider={i<length-1}/>)}</View>;
 if(variant==='recordedRows')return <View>{Array.from({length},(_,i)=><RecordedGame key={i} contained/>)}</View>;
 if(variant==='clubGames')return <SkeletonCard style={{paddingVertical:0,gap:0}}>{Array.from({length},(_,i)=><SharedGame key={i} divider={i>0}/>)}</SkeletonCard>;
 return <View style={{gap:itemGap ?? (event?listCard.eventSpacing:listCard.gameSpacing)}}>
  {Array.from({length},(_,i)=>variant==='fixtures'||variant==='captainFixtures'?<FixtureSkeleton key={i} management={variant==='captainFixtures'}/>:variant==='members'?<SkeletonCard key={i}><SkeletonRow/></SkeletonCard>:variant==='events'||variant==='upcoming'?<EventCard key={i} compact={variant==='upcoming'}/>:variant==='recordedGames'?<RecordedGame key={i}/>:<OfficialGame key={i}/>)}
 </View>;
}
export function ClubSelectorSkeleton(){
 return <SkeletonCard style={{paddingHorizontal:12,paddingVertical:10,borderRadius:12}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:12}}><Skeleton width={42} height={42} style={{borderRadius:12}}/>
   <View style={{flex:1,gap:5}}><SkeletonText variant="rowTitle" width="80%"/><SkeletonText width="65%"/></View><Skeleton width={62} height={13}/><Skeleton width={8} height={8}/>
  </View>
 </SkeletonCard>;
}
export function ClubHomeSkeleton(){
 const {colors}=useTheme();
 return <View style={{gap:20}}>
  <View style={{flexDirection:'row',height:49,borderBottomWidth:1,borderColor:colors.hairline}}>{[0,1,2,3].map(i=><View key={i} style={{flex:1,alignItems:'center',justifyContent:'center'}}><Skeleton width={50} height={14}/></View>)}</View>
  <SkeletonText variant="pageTitle" width={150}/>
  <SkeletonCard style={{paddingVertical:0,gap:0}}>{[0,1,2].map(i=><View key={i} style={{minHeight:80,paddingVertical:14,borderBottomWidth:i<2?1:0,borderColor:colors.hairline}}><SkeletonRow large/></View>)}</SkeletonCard>
  <SkeletonText variant="pageTitle" width={120}/>
  <SkeletonCard style={{paddingVertical:0}}><View style={{minHeight:80,paddingVertical:14}}><SkeletonRow large/></View></SkeletonCard>
 </View>;
}
export function DashboardSkeleton(){
 const {width,fontScale}=useWindowDimensions();const narrow=width<430 || fontScale>1.15;
 return <View style={{gap:16}}><SkeletonText variant="pageTitle" width="65%"/><SkeletonText width="40%"/>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>{[0,1,2,3].map(i=><View key={i} style={{width:narrow?'100%':'48%',flexGrow:1}}><SkeletonCard style={{padding:18,gap:10}}><Skeleton width={46} height={46}/><SkeletonText variant="rowTitle"/><SkeletonText variant="screenTitle" width={48}/><SkeletonText width="90%"/></SkeletonCard></View>)}</View>
 </View>;
}

function SharedGame({divider}:{divider:boolean}){
 const {colors}=useTheme();
 return <View style={{paddingVertical:14,gap:9,borderTopWidth:divider?1:0,borderColor:colors.hairline}}>
  <View style={{flexDirection:'row',gap:12,alignItems:'center'}}><Skeleton width={42} height={42} round/><View style={{flex:1,gap:4}}><SkeletonText variant="rowTitle"/><SkeletonText width="50%"/></View><SkeletonText variant="bodyStrong" width={34}/></View>
  <SkeletonText width="75%"/><SkeletonText variant="bodyStrong" width={85}/>
 </View>;
}
function FixtureSkeleton({management=false}:{management?:boolean}){
 if(management)return <SkeletonCard style={{gap:12}}><View style={{flexDirection:'row',gap:12,alignItems:'flex-start'}}><DateTile/><View style={{flex:1,minWidth:0,gap:5}}><SkeletonText variant="sectionLabel"/><SkeletonText variant="rowTitle"/><SkeletonText width="90%"/><SkeletonText width="70%"/></View></View><View style={{borderLeftWidth:3,borderLeftColor:'transparent',paddingLeft:10,gap:5}}><SkeletonText variant="bodyStrong" width="65%"/><SkeletonText width="70%"/><SkeletonText variant="body" width="90%"/></View><SkeletonText variant="bodyStrong" width="65%"/></SkeletonCard>;
 return <SkeletonCard style={{gap:12}}><SkeletonText variant="micro" width={180}/><View style={{flexDirection:'row',gap:12,alignItems:'flex-start'}}><DateTile/><View style={{flex:1,gap:6}}><SkeletonText variant="rowTitle"/><SkeletonText width="90%"/><SkeletonText width="80%"/></View></View><SkeletonText variant="bodyStrong" width="65%"/><SkeletonText width="55%"/></SkeletonCard>;
}

function RecentRatedGame({divider}:{divider:boolean}){
 const {colors}=useTheme();
 return <View style={{paddingVertical:12,borderBottomWidth:divider?1:0,borderColor:colors.hairlineFaint,flexDirection:'row',alignItems:'center',gap:10}}><View style={{flex:1,minWidth:0,gap:5}}><SkeletonText variant="bodyStrong"/><SkeletonText width={40}/><SkeletonText width="85%"/></View><Skeleton width={84} height={44}/></View>;
}
