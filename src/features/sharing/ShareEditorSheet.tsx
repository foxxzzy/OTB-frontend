import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ScrollView,View,useWindowDimensions} from 'react-native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {SwitchRow} from '@/components/ui/SwitchRow';
import {CheckboxRow} from '@/components/ui/CheckboxRow';
import {SegmentedControl} from '@/components/ui/SegmentedControl';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useFocusedData} from '@/hooks/useFocusedData';
import {listClubs} from '@/features/club/clubRepository';
import type {Game} from '@/features/games/gameTypes';
import {ChessBoard} from '@/features/chessboard/ChessBoard';
import {replayGame,formatPlyLabel} from '@/features/games/gameReplay';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {getShareEditor,previewShare,saveShare,revokeShare} from './sharingRepository';
import type {ShareEditorContext,ShareInput,SharePreview} from './types';
import {MoveSelectionSlider} from './MoveSelectionSlider';
import {SegmentReplay} from './SegmentReplay';
import type {ClubSummary} from '@/features/club/clubApiTypes';

export function ShareEditorSheet({game,onClose,onChanged}:{game:Game;onClose:()=>void;onChanged:()=>void}){
 const writing=useRef(false);
 const load=useCallback(async(signal?:AbortSignal)=>{const [context,clubs]=await Promise.all([getShareEditor(game.id,signal),listClubs(signal)]);return {context,clubs};},[game.id]);
 const {state,reload}=useFocusedData(load,'Couldn’t load sharing options.');
 return <BottomSheet visible title="Share your game" headerAction={<Button label="Close" variant="link" size="small" onPress={()=>{if(!writing.current)onClose();}}/>} onClose={()=>{if(!writing.current)onClose();}}>
  {state.status==='loading'&&<LoadingState inset={false} variant="board"/>}
  {state.status==='error'&&<ErrorState state={state} onRetry={reload} local/>}
  {state.status==='ready'&&!state.refreshError&&<Editor key={`${game.id}:${state.data.context.sourceRevision}:${state.data.context.configuration?.version}:${state.data.context.canShareName}`} game={{...game,moves:state.data.context.moves}} {...state.data} onWriting={value=>{writing.current=value;}} onClose={onClose} onChanged={onChanged} onRefresh={reload}/>}
  {state.status==='ready'&&state.refreshError&&<ErrorState state={state} onRetry={reload} local/>}
 </BottomSheet>;
}
function Editor({game,context,clubs,onClose,onChanged,onWriting,onRefresh}:{game:Game;context:ShareEditorContext;clubs:ClubSummary[];onClose:()=>void;onChanged:()=>void;onWriting:(busy:boolean)=>void;onRefresh:()=>Promise<void>}){
 const config=context.configuration;const {height}=useWindowDimensions();
 const [step,setStep]=useState<'edit'|'preview'>('edit');
 const [range,setRange]=useState<'all'|'selected'>(config&&(config.startPly!==1||config.endPly!==game.moves.length)?'selected':'all');
 const [start,setStart]=useState(config?.startPly??1),[end,setEnd]=useState(Math.min(config?.endPly??game.moves.length,game.moves.length));
 const [named,setNamed]=useState(config?.shareOwnName??false),[confirmedName,setConfirmedName]=useState(config?.shareOwnName??false),[askName,setAskName]=useState(false);
 const [clubIds,setClubs]=useState(config?.clubIds??clubs.filter(c=>c.status==='approved').slice(0,1).map(c=>c.id));
 const [selecting,setSelecting]=useState<'start'|'end'|null>(null),[cursor,setCursor]=useState(config?.startPly??0);
 const [previewAttempt,retryPreview]=useState(0);
 const [previewState,setPreview]=useState<{key:string;data:SharePreview}|null>(null),[previewError,setPreviewError]=useState<string|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 const pending=useRef(false),version=useRef(0),mounted=useRef(true);
 useEffect(()=>()=>{mounted.current=false;},[]);
 const input=useMemo<ShareInput>(()=>({startPly:range==='all'?1:start,endPly:range==='all'?game.moves.length:end,shareOwnName:named,clubIds,sourceRevision:context.sourceRevision,expectedVersion:config?.version??null,confirmName:confirmedName}),[range,start,end,game.moves.length,named,clubIds,context.sourceRevision,config?.version,confirmedName]);
 const previewKey=JSON.stringify(input);
 const preview=previewState?.key===previewKey?previewState.data:null;
 useEffect(()=>{
  const id=++version.current,controller=new AbortController();setPreview(null);setPreviewError(null);
  if(!game.moves.length||!clubIds.length)return()=>controller.abort();
  const timer=setTimeout(()=>{void previewShare(game.id,input,controller.signal).then(dto=>{if(id===version.current&&!controller.signal.aborted)setPreview({key:previewKey,data:dto});}).catch(e=>{if(!controller.signal.aborted&&id===version.current)setPreviewError(getErrorMessage(e,'Couldn’t load the preview.'));});},200);
  return()=>{clearTimeout(timer);controller.abort();};
 },[game.id,game.moves.length,clubIds.length,input,previewAttempt,previewKey]);
 const positions=useMemo(()=>replayGame(game.moves),[game.moves]);
 const lastPly=positions.length-1;
 const minimum=range==='all'?0:selecting==='start'?1:start;
 const maximum=range==='selected'&&!selecting?Math.min(end,lastPly):lastPly;
 const current=Math.max(0,Math.min(Math.max(minimum,cursor),maximum));
 const position=positions[current];
 const moveLabel=formatPlyLabel(position);
 const selectingRange=range==='selected'&&selecting!==null;
 const confirmBoundary=()=>{
  if(selecting==='start'){
   setStart(current);setEnd(Math.max(end,current));setCursor(Math.min(lastPly,Math.max(end,current)));setSelecting('end');
  }else if(selecting==='end'){
   setEnd(current);setSelecting(null);setAskName(false);setStep('preview');
  }
 };
 const submit=async()=>{if(pending.current||!preview||selectingRange||askName||step!=='preview')return;pending.current=true;onWriting(true);setBusy(true);setError(null);try{await saveShare(game.id,input);if(mounted.current){onChanged();onClose();}}catch(e){if(mounted.current)setError(getErrorMessage(e,'Couldn’t share this game.'));}finally{pending.current=false;onWriting(false);if(mounted.current)setBusy(false);}};
 return <View style={{height:height*.8,flexShrink:1,gap:10}}>
  <ScrollView key={step} pointerEvents={busy?'none':'auto'} contentContainerStyle={{gap:16,paddingBottom:16}} nestedScrollEnabled>
   {step==='edit'?<>
   <Text tone="secondary">Choose which moves to share and how your game will appear to others.</Text>
   {config?.suspensionReason==='source_changed'&&<Text tone="warning">This game has changed. Review your sharing selection to share the updated version.</Text>}
   {(config?.suspensionReason==='legacy_review'||config?.suspensionReason==='invalid_source')&&<Text tone="warning">Review this saved game’s moves and sharing selection before publishing.</Text>}
   <SegmentedControl fill emphasis="accent" style={{alignSelf:'stretch'}} options={[{value:'all',label:'Entire game'},{value:'selected',label:'Selected moves'}]} value={range} onChange={v=>{if(busy||v===range)return;setRange(v);setSelecting(v==='selected'?'start':null);setCursor(v==='selected'?start:0);}}/>
   {game.moves.length>0&&<View style={{gap:10}}>
    {selectingRange&&<Text variant="bodyStrong">{selecting==='start'?'1. Choose the start move':'2. Choose the end move'}</Text>}
    <Text tone="copper" accessibilityLiveRegion="polite">{moveLabel}</Text>
    <MoveSelectionSlider minimum={Math.min(minimum,lastPly)} maximum={maximum} value={current} valueLabel={moveLabel} label={selectingRange?selecting==='start'?'Start move':'End move':'Review moves'} onChange={setCursor} disabled={busy}/>
    <View style={{maxWidth:320,width:'100%',alignSelf:'center'}}><ChessBoard fen={position.fen} orientation="white" lastMove={position.lastMove}/></View>
    {selectingRange&&<Button label={selecting==='start'?'Confirm start':'Confirm end'} variant="secondary" onPress={confirmBoundary} disabled={busy||lastPly<1}/>}
    {range==='selected'&&!selecting&&<>
     <Text tone="copper">Sharing {formatPlyLabel({ply:start,san:game.moves[start-1],fen:''})} to {formatPlyLabel({ply:end,san:game.moves[end-1],fen:''})}</Text>
     <View style={{flexDirection:'row',gap:8}}>
      <Button label="Change start" variant="secondary" size="small" style={{flex:1}} disabled={busy} onPress={()=>{setSelecting('start');setCursor(start);}}/>
      <Button label="Change end" variant="secondary" size="small" style={{flex:1}} disabled={busy} onPress={()=>{setSelecting('end');setCursor(end);}}/>
     </View>
    </>}
   </View>}
   {context.canShareName?<SwitchRow label="Share anonymously" description="When enabled, your name will not appear on the shared game." value={!named} disabled={busy} onValueChange={anonymous=>{if(!anonymous&&context.requiresNameConfirmation){setAskName(true);}else{setNamed(!anonymous);setConfirmedName(false);}}}/>:<Text variant="bodyStrong">This game will be shared anonymously.</Text>}
   {askName&&<View style={{gap:8}}><Text variant="bodyStrong">Share with your name?</Text><Text tone="secondary">Other players who can view this game will be able to see your name. Your opponent’s name will stay hidden.</Text><Button label="Keep Anonymous" variant="secondary" onPress={()=>{setAskName(false);setNamed(false);setConfirmedName(false);}}/><Button label="Share My Name" onPress={()=>{setAskName(false);setNamed(true);setConfirmedName(true);}}/></View>}
   <Text variant="bodyStrong">Share with clubs</Text>
   {clubs.filter(c=>c.status==='approved').map(club=><CheckboxRow key={club.id} label={club.name} checked={clubIds.includes(club.id)} disabled={busy} onPress={()=>setClubs(ids=>ids.includes(club.id)?ids.filter(id=>id!==club.id):[...ids,club.id])}/>)}
   {!clubs.some(c=>c.status==='approved')&&<Text tone="muted">Join a club before sharing. Your game stays saved privately.</Text>}
   {!game.moves.length&&<Text tone="muted">Add recorded moves before sharing this game.</Text>}
   {config?.isActive&&<Button label="Stop Sharing" variant="destructive" disabled={busy} onPress={async()=>{if(pending.current)return;pending.current=true;onWriting(true);setBusy(true);try{await revokeShare(game.id,config.version);if(mounted.current){onChanged();onClose();}}catch(e){if(mounted.current)setError(getErrorMessage(e,'Couldn’t stop sharing.'));}finally{pending.current=false;onWriting(false);if(mounted.current)setBusy(false);}}}/>}
   </>:<>
    <Text variant="bodyStrong" accessibilityRole="header">Preview</Text>
    <Text tone="secondary">This is how your game will appear when shared.</Text>
    {preview&&<>
     <Text variant="pageTitle">{preview.whiteDisplayName} vs {preview.blackDisplayName}</Text>
     <Text tone="muted">{preview.result} · Moves {Math.ceil(preview.startPly/2)}–{Math.ceil(preview.endPly/2)}</Text>
     <SegmentReplay key={previewKey} game={preview}/>
    </>}
    {!preview&&!previewError&&clubIds.length>0&&game.moves.length>0&&<LoadingState inset={false} variant="board" count={1}/>}
    {!clubIds.length&&<Text tone="muted">Choose a club in Edit before sharing your game.</Text>}
   </>}
   {previewError&&<View><Text accessibilityRole="alert" tone="loss">{previewError}</Text><Button label="Retry preview" variant="link" onPress={()=>retryPreview(n=>n+1)}/></View>}
   {error&&<View><Text accessibilityRole="alert" tone="loss">{error}</Text><Button label="Refresh sharing options" variant="link" onPress={()=>void onRefresh()}/></View>}
  </ScrollView>
  {step==='preview'?<>
   <Button testID="share-publish" label={busy?'Saving…':config?.isActive?'Update Share':'Share Game'} disabled={busy||!preview||askName||selectingRange} onPress={()=>void submit()}/>
   <Button testID="share-edit" label="Edit" variant="secondary" disabled={busy} onPress={()=>{setStep('edit');setError(null);}}/>
  </>:<Button testID="share-preview" label="Preview Game" disabled={busy||!preview||askName||selectingRange} onPress={()=>setStep('preview')}/>}
  <Button label="Cancel" variant="ghost" disabled={busy} onPress={onClose}/>
 </View>;
}
