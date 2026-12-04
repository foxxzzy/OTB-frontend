import {isSharedGame,shareCards} from './validation';
import {replayGame} from '@/features/games/gameReplay';
const dto={shareId:'publication',canManage:false,whiteDisplayName:'White',blackDisplayName:'Black',startingFen:replayGame([])[0].fen,selectedMoves:['e4'],startPly:1,endPly:1,result:'*',eco:null};
test('public caches cannot accept full/private rows, nested identities, comments or malformed positions',()=>{
 expect(isSharedGame(dto)).toBe(true);
 for(const extra of [{owner_id:'account'},{opponentName:'Private'},{playerIdentity:{ecf:'Private'}},{selectedMoves:['e4 {Private}']},{startingFen:'malformed'}])expect(isSharedGame({...dto,...extra})).toBe(false);
 const {selectedMoves:_,startingFen:__,...card}=dto;expect(shareCards([card])).toEqual([card]);expect(()=>shareCards([{...card,game_id:'private'}])).toThrow();
});
