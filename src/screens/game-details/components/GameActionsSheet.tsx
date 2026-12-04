import {useRef, useState} from 'react';
import {ScrollView, View, useWindowDimensions} from 'react-native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {deleteGame} from '@/features/games/gameRepository';
import {getErrorMessage} from '@/lib/supabase/dataErrors';

export type GameMenuSection = {title: string; actions: {label: string; onPress: () => void}[]};
/** Only pass owner-only capabilities after loading through the private game query. */
export function GameActionsSheet({sections, gameId, onClose, onDeleted}: {sections: GameMenuSection[]; gameId?: string; onClose: () => void; onDeleted?: () => void}) {
 const [confirming, setConfirming] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string|null>(null);
 const pending = useRef(false), {height} = useWindowDimensions();
 const close = () => {if (!pending.current) onClose();};
 const remove = async () => {
  if (!gameId || pending.current) return;
  pending.current = true; setBusy(true); setError(null);
  try {await deleteGame(gameId); onDeleted?.();} catch (e) {setError(getErrorMessage(e, 'Couldn’t delete this game.'));} finally {pending.current = false; setBusy(false);}
 };
 return <BottomSheet visible title={confirming ? 'Delete this game?' : 'Game options'} onClose={close}>
  {confirming ? <View style={{gap: 14, paddingTop: 10}}>
   <Text tone="secondary">The saved game and its moves will be permanently removed, and its shares will stop working. The official ECF result, if linked, is kept.</Text>
   {error && <Text accessibilityRole="alert" tone="loss">{error}</Text>}
   <Button label={busy ? 'Deleting…' : 'Delete game'} variant="destructive" disabled={busy} onPress={() => void remove()}/>
   <Button label="Keep game" variant="ghost" disabled={busy} onPress={() => {setConfirming(false); setError(null);}}/>
  </View> : <ScrollView style={{maxHeight: height * .65, marginHorizontal: -20}}>
   {sections.filter(section => section.actions.length).map(section => <View key={section.title}>
    <Text variant="sectionLabel" tone="muted" style={{paddingHorizontal: 20, paddingTop: 18, paddingBottom: 6}}>{section.title}</Text>
    {section.actions.map(action => <NavigationRow key={action.label} {...action}/>)}
   </View>)}
   {gameId && <View style={{paddingTop: 16}}><NavigationRow label="Delete game" tone="destructive" onPress={() => setConfirming(true)}/></View>}
  </ScrollView>}
 </BottomSheet>;
}
