import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { GameRow } from '@/features/games/components/GameRow';
import type { Game } from '@/features/games/gameTypes';

export function LastGameSection({ games }: { games: Game[] }) {
  const navigation = useNavigation();
  if(!games.length)return null;
  return <View style={{marginTop:24}}>
    <SectionHeader title="Your saved games" inset action={{label:'View library',onPress:()=>navigation.navigate('MainTabs',{screen:'Games'})}} style={{paddingBottom:8}}/>
    {games.slice(0,3).map(game=><GameRow key={game.id} game={game} onPress={()=>navigation.navigate('GameDetails',{gameId:game.id})}/>)}
  </View>;
}
