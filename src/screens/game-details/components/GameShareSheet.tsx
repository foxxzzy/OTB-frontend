import * as Linking from 'expo-linking';
import * as Clipboard from 'expo-clipboard';
import {useRef, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useToast} from '@/components/ui/toast/ToastProvider';
import type {FocusedDataState} from '@/hooks/useFocusedData';
import type {ShareEditorContext} from '@/features/sharing/types';
import {getShare, revokeShare} from '@/features/sharing/sharingRepository';
import {getErrorMessage} from '@/lib/supabase/dataErrors';

export function gameSharingStatus(state: FocusedDataState<ShareEditorContext>): string {
 if (state.status === 'loading' || state.status === 'ready' && state.refreshing) return 'Checking sharing status…';
 if (state.status === 'error' || state.status === 'ready' && state.refreshError) return 'Sharing status unavailable';
 if (state.status !== 'ready' || !state.data.configuration) return 'Private game';
 if (state.data.configuration.isActive) return 'Shared with clubs';
 return state.data.configuration.suspensionReason === 'source_changed' ? 'Sharing paused · review updated moves' : 'Private game';
}
export function GameShareSheet({gameId, state, reload, onClose, onConfigure, onView, onChanged}: {gameId: string; state: FocusedDataState<ShareEditorContext>; reload: () => Promise<void>; onClose: () => void; onConfigure: () => void; onView: (shareId: string) => void; onChanged: () => void}) {
 const toast = useToast();
 const [confirming, setConfirming] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string|null>(null), pending = useRef(false);
 const ready = state.status === 'ready' && !state.refreshError && !state.refreshing;
 const config = ready ? state.data.configuration : null;
 const close = () => {if (!pending.current) onClose();};
 const revoke = async () => {
  if (!config || pending.current) return;
  pending.current = true; setBusy(true); setError(null);
  try {await revokeShare(gameId, config.version); setConfirming(false); onChanged();} catch (e) {setError(getErrorMessage(e, 'Couldn’t stop sharing. Refresh and try again.'));} finally {pending.current = false; setBusy(false);}
 };
 return <BottomSheet visible title={confirming ? 'Stop sharing?' : 'Game sharing'} onClose={close}>
  {state.status === 'loading' || state.status === 'ready' && state.refreshing ? <LoadingState inset={false} variant="actions" count={1}/> : null}
  {(state.status === 'error' || state.status === 'ready' && state.refreshError) && <ErrorState state={state} onRetry={reload} local/>}
  {ready && <ScrollView style={{flexShrink: 1}} contentContainerStyle={{paddingTop: 10, gap: 14}}>
   {confirming ? <>
    <Text tone="secondary">Other players will no longer be able to open this share. Your private game and moves stay saved. Club reporting access is managed separately.</Text>
    <Button label={busy ? 'Stopping…' : 'Stop sharing'} disabled={busy} onPress={() => void revoke()}/>
    <Button label="Keep sharing" variant="ghost" disabled={busy} onPress={() => setConfirming(false)}/>
   </> : <>
    <Text tone={config?.isActive ? 'copper' : 'secondary'}>{gameSharingStatus(state)}</Text>
    <View pointerEvents={busy ? 'none' : 'auto'} style={{marginHorizontal: -20}}>
     {config?.isActive && <NavigationRow label="View shared game" onPress={() => onView(config.shareId)}/>}
     <NavigationRow label={config?.isActive ? 'Edit Share' : config?.suspensionReason === 'source_changed' ? 'Review Share' : 'Share Game'} onPress={onConfigure}/>
     {config?.isActive && <>
      <NavigationRow label="Copy share link" onPress={async () => {if (pending.current) return; pending.current = true; setBusy(true); setError(null); try {await getShare(config.shareId); await Clipboard.setStringAsync(Linking.createURL(`shares/${config.shareId}`)); toast('Share link copied');} catch (e) {setError(getErrorMessage(e, 'Couldn’t copy this share link.'));} finally {pending.current = false; setBusy(false);}}}/>
      <NavigationRow label="Stop sharing" onPress={() => setConfirming(true)}/>
     </>}
    </View>
   </>}
  </ScrollView>}
  {error && <View style={{gap: 6, paddingTop: 10}}><Text accessibilityRole="alert" tone="loss">{error}</Text><Button label="Refresh sharing status" variant="link" disabled={busy} onPress={() => void reload()}/></View>}
 </BottomSheet>;
}
