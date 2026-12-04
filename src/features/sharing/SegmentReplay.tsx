import {useMemo,useState} from 'react';
import {View} from 'react-native';
import {ChessBoard} from '@/features/chessboard/ChessBoard';
import {MoveList} from '@/features/games/components/MoveList';
import {replayGame,formatPlyLabel} from '@/features/games/gameReplay';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import type {SharePreview} from './types';
/** Receives only the published segment; no access to a private game repository. */
export function SegmentReplay({game}:{game:SharePreview}){
 const positions=useMemo(()=>replayGame(game.selectedMoves,game.startingFen),[game.selectedMoves,game.startingFen]);const [ply,setPly]=useState(0);
 const index=Math.min(ply,positions.length-1),position=positions[index];
 return <View style={{gap:10}}><View style={{width:'100%',maxWidth:360,alignSelf:'center'}}><ChessBoard fen={position.fen} orientation="white" lastMove={position.lastMove}/></View>
  <View style={{flexDirection:'row',justifyContent:'space-between'}}><Button label="Previous" variant="secondary" size="small" disabled={!index} onPress={()=>setPly(Math.max(0,index-1))}/><Button label="Next" variant="secondary" size="small" disabled={index>=positions.length-1} onPress={()=>setPly(index+1)}/></View>
  <Text variant="caption" tone="muted">{formatPlyLabel(position,game.startPly)}</Text>
  <MoveList moves={game.selectedMoves} firstPly={game.startPly} currentPly={index} onSelectPly={setPly} maxHeight={180}/>
 </View>;
}
