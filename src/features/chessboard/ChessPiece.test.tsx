import { ChessPiece, type PieceRole } from './ChessPiece';
jest.mock('react-native-svg',()=>({SvgXml:'SvgXml'}));
test('all keypad and promotion pieces scale the entire 45-unit artwork into their visible icon',()=>{
  for(const colour of ['white','black'] as const) for(const role of ['king','queen','rook','bishop','knight','pawn'] as PieceRole[]){
    const piece=ChessPiece({colour,role,size:28});
    expect(piece?.props).toMatchObject({width:28,height:28,viewBox:'0 0 45 45',preserveAspectRatio:'xMidYMid meet'});
    expect(piece?.props.xml).toContain('width="45" height="45"');
  }
});
