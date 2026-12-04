import {renderHook,act} from '@testing-library/react-native';
import {useMoveDraft} from './useMoveDraft';
test('draft undo and subsequent replacement preserve the accepted prefix without mutating input',async()=>{
 const initial=['e4','e5','Nf3'];const {result}=await renderHook(()=>useMoveDraft(initial));
 await act(()=>result.current.undo());await act(()=>result.current.play('Bc4'));
 expect(result.current.moves).toEqual(['e4','e5','Bc4']);expect(initial).toEqual(['e4','e5','Nf3']);
 expect(result.current.positions).toHaveLength(4);expect(result.current.current.ply).toBe(3);
});
test('illegal typed moves cannot append a corrupt draft, and a partially invalid paste is atomic',async()=>{
 const {result}=await renderHook(()=>useMoveDraft(['e4','e5']));
 await act(()=>result.current.play('Qh8'));expect(result.current.moves).toEqual(['e4','e5']);
 await act(()=>result.current.playMany(['Nf3','Ke6']));expect(result.current.moves).toEqual(['e4','e5']);
 await act(()=>result.current.playMany(['Nf3','Nc6']));expect(result.current.moves).toEqual(['e4','e5','Nf3','Nc6']);
});
test('rapid edits use the current position and clearing a draft returns the actual initial board',async()=>{
 const {result}=await renderHook(()=>useMoveDraft());const start=result.current.current.fen;
 await act(()=>{result.current.play('e4');result.current.play('e5');result.current.play('Nf3');});
 expect(result.current.moves).toEqual(['e4','e5','Nf3']);
 await act(()=>result.current.clear());expect(result.current.moves).toEqual([]);expect(result.current.current.fen).toBe(start);
});
