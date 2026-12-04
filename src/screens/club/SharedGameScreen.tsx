import {ContentReportAction} from '@/features/moderation/ContentReportAction';
import * as Linking from 'expo-linking';
import {isSharedGame} from '@/features/sharing/validation';
import {useCallback,useState} from 'react';
import {View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {getShare,getSharePgn,moderateShare} from '@/features/sharing/sharingRepository';
import {SegmentReplay} from '@/features/sharing/SegmentReplay';
import {useFocusedData} from '@/hooks/useFocusedData';
import {LocalEngineProvider} from '@/features/analysis/engine';
import {Analysis} from '@/screens/analysis/AnalysisScreen';
export function SharedGameScreen({route}:RootScreenProps<'SharedGame'>){
 const {shareId,clubId}=route.params;const navigation=useNavigation(),toast=useToast();const [analysis,setAnalysis]=useState(false),[busy,setBusy]=useState(false);
 const load=useCallback((signal?:AbortSignal)=>getShare(shareId,clubId,signal),[shareId,clubId]);const {state,reload}=useFocusedData(load,'This share is no longer available.',30_000);
 const game=state.status==='ready'&&!state.refreshing&&!state.refreshError&&isSharedGame(state.data)?state.data:null;
 if(game&&analysis)return <LocalEngineProvider><Analysis game={{moves:game.selectedMoves,colour:'white',startingFen:game.startingFen,firstPly:game.startPly}} onBack={()=>setAnalysis(false)}/></LocalEngineProvider>;
 return <Screen header={<ScreenHeader backLabel="Club games" actions={game&&<ContentReportAction target={{type:'share',targetId:shareId,...(clubId?{clubId}:{})}}/>}/>}>
  {(state.status==='loading'||state.status==='ready'&&state.refreshing)&&<LoadingState variant="board"/>}
  {(state.status==='error'||state.status==='ready'&&state.refreshError)&&<ErrorState state={state} onRetry={reload}/>}
  {game&&<View style={{paddingHorizontal:20,gap:14}}><Text variant="pageTitle">{game.whiteDisplayName} vs {game.blackDisplayName}</Text><Text tone="muted">{game.result} · Moves {Math.ceil(game.startPly/2)}–{Math.ceil(game.endPly/2)}</Text><SegmentReplay key={`${shareId}:${game.startPly}:${game.endPly}`} game={game}/>
   <Button label="Analyse shared moves" onPress={()=>setAnalysis(true)}/>
   <Button label="Copy share link" variant="secondary" onPress={async()=>{try{await getShare(shareId,clubId);await Clipboard.setStringAsync(Linking.createURL(`shares/${shareId}`));toast('Share link copied');}catch{toast('This share is no longer available.');}}}/>
   <Button label="Copy shared PGN" variant="secondary" onPress={async()=>{try{await Clipboard.setStringAsync(await getSharePgn(shareId));toast('Shared PGN copied');}catch{toast('This share could not be exported. Refresh and try again.');}}}/>
   {clubId&&game.canManage&&<Button label="Open authorised club record" variant="link" onPress={()=>navigation.navigate('ClubRecord',{clubId,shareId})}/>}
   {clubId&&game.canManage&&<Button label="Remove from club feed" variant="link" disabled={busy} onPress={async()=>{setBusy(true);try{await moderateShare(clubId,shareId,'hide');navigation.goBack();}catch{toast('Couldn’t remove this share');}finally{setBusy(false);}}}/>}

  </View>}
 </Screen>;
}
