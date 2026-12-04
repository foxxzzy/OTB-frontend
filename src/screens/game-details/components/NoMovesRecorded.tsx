import {View} from 'react-native';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {makeStyles} from '@/styles';

export function NoMovesRecorded({official, onAddMoves, disabled = false}: {official: boolean; onAddMoves: () => void; disabled?: boolean}) {
 const styles = useStyles();
 return <View style={styles.card}>
  <Text variant="headline">Record your game</Text>
  <Text tone="secondary">{official ? 'Your result has been imported from the ECF. Add your moves to replay and analyse the game.' : 'Your result is saved. Add your moves to replay the game and explore it with analysis.'}</Text>
  <Button label="Add game moves" onPress={onAddMoves} disabled={disabled}/>
 </View>;
}
const useStyles = makeStyles(theme => ({card: {backgroundColor: theme.colors.surface, borderRadius: 18, padding: 22, gap: 16, marginTop: 12}}));
