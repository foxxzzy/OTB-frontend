import {useCallback} from 'react';
import {View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {EmptyState} from '@/components/ui/EmptyState';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {useFocusedData} from '@/hooks/useFocusedData';
import {listClubRecords,getClubRecord,getShareRecord} from '@/features/sharing/sharingRepository';
import {SegmentReplay} from '@/features/sharing/SegmentReplay';
import {replayGame} from '@/features/games/gameReplay';
export function ClubRecordsScreen({route}:RootScreenProps<'ClubRecords'>){
 const navigation=useNavigation();const {clubId}=route.params;const load=useCallback((signal?:AbortSignal)=>listClubRecords(clubId,signal),[clubId]);const {state,reload}=useFocusedData(load,'Couldn’t verify club record access.');
 return <Screen header={<ScreenHeader backLabel="Club management"/>}><Text variant="pageTitle" style={{paddingHorizontal:20}}>Club game records</Text>
 {state.status==='loading'&&<LoadingState variant="games"/>}{state.status==='error'&&<ErrorState state={state} onRetry={reload}/>}
 {state.status==='ready'&&!state.refreshing&&!state.refreshError&&<>{!state.data.length&&<EmptyState title="No club records" message="Players can grant reporting access separately from their private game page."/>}{state.data.map(r=><NavigationRow key={r.recordId} label={`${r.whiteName} vs ${r.blackName}`} detail={`${r.playedOn} · ${r.result}`} onPress={()=>navigation.navigate('ClubRecord',{clubId,recordId:r.recordId})}/>)}</>}
 </Screen>;
}
export function ClubRecordScreen({route}:RootScreenProps<'ClubRecord'>){
 const {clubId,recordId,shareId}=route.params;
 const load=useCallback((signal?:AbortSignal)=>recordId?getClubRecord(clubId,recordId,signal):getShareRecord(clubId,shareId!,signal),[clubId,recordId,shareId]);const {state,reload}=useFocusedData(load,'Couldn’t verify club administration access.',30_000);
 const r=state.status==='ready'&&!state.refreshing&&!state.refreshError?state.data:null;
 return <Screen header={<ScreenHeader backLabel="Club records"/>}>
 {(state.status==='loading'||state.status==='ready'&&state.refreshing)&&<LoadingState variant="board"/>}
 {(state.status==='error'||state.status==='ready'&&state.refreshError)&&<ErrorState state={state} onRetry={reload}/>}
 {r&&<View style={{paddingHorizontal:20,gap:12}}><Text variant="pageTitle">{r.whiteName} vs {r.blackName}</Text><Text tone="copper">Authorised club reporting record</Text><Text tone="muted">{r.playedOn} · {r.result}</Text>
 <Text tone="secondary">White: {[r.whiteEcf&&`ECF ${r.whiteEcf}`,r.whiteFide&&`FIDE ${r.whiteFide}`].filter(Boolean).join(' · ')||'No chess identifier'}</Text><Text tone="secondary">Black: {[r.blackEcf&&`ECF ${r.blackEcf}`,r.blackFide&&`FIDE ${r.blackFide}`].filter(Boolean).join(' · ')||'No chess identifier'}</Text>
 {r.movesNeedReview&&<Text tone="warning">The recorded moves need owner review before they can be replayed.</Text>}
 <SegmentReplay game={{whiteDisplayName:r.whiteName,blackDisplayName:r.blackName,startingFen:replayGame([])[0].fen,selectedMoves:r.moves,startPly:1,endPly:r.moves.length,result:r.result,eco:null}}/></View>}
 </Screen>;
}
