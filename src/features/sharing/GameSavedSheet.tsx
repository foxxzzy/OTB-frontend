import {BottomSheet} from '@/components/ui/BottomSheet';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
export function GameSavedSheet({visible,onClose,onShare}:{visible:boolean;onClose:()=>void;onShare:()=>void}){
 return <BottomSheet visible={visible} title="Game saved!" onClose={onClose}>
  <Text tone="copper" variant="rowTitle" accessibilityLabel="Saved successfully">✓</Text>
  <Text style={{marginVertical:16}}>Your game has been saved privately. Would you like to share it with other players?</Text>
  <Button label="Customise & Share" onPress={onShare}/><Button label="Not Now" variant="ghost" onPress={onClose}/>
 </BottomSheet>;
}
