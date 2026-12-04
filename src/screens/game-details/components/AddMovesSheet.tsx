import {View} from 'react-native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {NavigationRow} from '@/components/ui/NavigationRow';

export function AddMovesSheet({onClose, onBoard, onPgn, onLink}: {onClose: () => void; onBoard: () => void; onPgn: () => void; onLink?: () => void}) {
 return <BottomSheet visible title="Add game moves" onClose={onClose}><View style={{marginHorizontal: -20, marginTop: 12}}>
  <NavigationRow label="Enter moves on chessboard" detail="Play through the game; you can also use the chess keypad." onPress={onBoard}/>
  <NavigationRow label="Paste/import PGN" detail="Import the recorded moves from a PGN." onPress={onPgn}/>
  {onLink && <NavigationRow label="Link an existing recorded game" detail="Keep the game you already saved and its moves." onPress={onLink}/>}
 </View></BottomSheet>;
}
