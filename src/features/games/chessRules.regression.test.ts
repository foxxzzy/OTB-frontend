import {Chess} from 'chess.js';
import {replayGame} from './gameReplay';
import {readPgnForGame} from './pgn';
test.each([
 ['castling',['e4','e5','Nf3','Nc6','Bb5','a6','Ba4','Nf6','O-O']],
 ['en passant',['e4','a6','e5','d5','exd6']],
 ['promotion and check',['a4','h5','a5','h4','a6','h3','axb7','hxg2','bxa8=Q','gxf1=Q+']],
 ['checkmate',['f3','e5','g4','Qh4#']],
 ['nonstandard legal opening',['a3','h6','h3','a6','Nc3','Nc6']],
])('%s survives PGN parsing and replay with every ply intact',(_name,moves)=>{
 const chess=new Chess();for(const san of moves)chess.move(san);
 const result=readPgnForGame(chess.pgn(),{result:'1-0'});expect(result.ok).toBe(true);
 if(!result.ok)throw Error(result.message);
 expect(result.moves).toEqual(chess.history());const positions=replayGame(result.moves);
 expect(positions).toHaveLength(moves.length+1);expect(positions.at(-1)?.fen).toBe(chess.fen());
});
test('a long legal game round trips without losing or reordering moves',()=>{
 const chess=new Chess();for(let i=0;i<100;i++)for(const move of ['Nf3','Nf6','Ng1','Ng8'])chess.move(move);
 const result=readPgnForGame(chess.pgn(),{result:'1/2-1/2'});expect(result.ok).toBe(true);
 if(result.ok){expect(result.moves).toHaveLength(400);expect(replayGame(result.moves).at(-1)?.fen).toBe(chess.fen());}
});
test('damaged saved SAN replays only its valid prefix; invalid PGN cannot return partial saved moves',()=>{
 expect(replayGame(['e4','e5','Qh8','Nc6'])).toHaveLength(3);
 expect(readPgnForGame('1. e4 e5 2. Qh8',{result:'1-0'}).ok).toBe(false);
});
