import type {Game} from '@/features/games/gameTypes';
import type {EcfResult} from './archiveTypes';
import {combineArchive,filterArchive,gameDifferences,suggestedGames} from './archiveModel';
import {DEFAULT_GAME_FILTERS} from '@/features/games/filterGames';

const result={id:'official',played_on:'2026-10-04',opponent_number:'123456',opponent_name:'Fox, Eoin',domain:'S',colour:'white',result:'1-0',event_name:'League'} as EcfResult;
const game={id:'recorded',playedOn:'2026-10-04',opponent:{id:'opponent',name:'Eoin Fox',ecfCode:'123456A'},colour:'white',result:'1-0',eventName:'League',timeControl:'90+30',moves:['e4','e5'],eco:'C20',ecfResultId:null} as Game;
test('late ECF results suggest existing games without automatically merging same-day records',()=>{
  const other={...game,id:'other',result:'0-1' as const};
  expect(suggestedGames([game,other],result)).toHaveLength(2);
  expect(gameDifferences(other,result)).toContain('Result: recorded 0-1; ECF 1-0');
  expect(game.ecfResultId).toBeNull();
  expect(suggestedGames([{...game,opponent:{...game.opponent,ecfCode:'999999A'}}],result)).toEqual([]);
});
test('All shows linked game once, Unlinked excludes ECF links, and official rows without moves have no opening',()=>{
  expect(combineArchive([game],[result])).toHaveLength(2);
  const linked={...game,ecfResultId:'official'};
  const combined=combineArchive([linked,{...game,id:'casual'}],[result]);
  expect(combined).toHaveLength(2);
  expect(filterArchive(combined,'ecf',DEFAULT_GAME_FILTERS)).toHaveLength(1);
  expect(filterArchive(combined,'unlinked',DEFAULT_GAME_FILTERS).map(e=>e.game?.id)).toEqual(['casual']);
  expect(filterArchive(combineArchive([],[result]),'all',{...DEFAULT_GAME_FILTERS,openingFamily:'Sicilian Defense'})).toEqual([]);
  expect(filterArchive(combineArchive([],[result]),'all',{...DEFAULT_GAME_FILTERS,query:'eoin',colour:'white',outcome:'win'})).toHaveLength(1);
});
test('unlinking restores two independent archive entries without deleting recorded moves',()=>{
  const linked={...game,ecfResultId:'official'};
  expect(combineArchive([linked],[result])).toHaveLength(1);
  const unlinked={...linked,ecfResultId:null};
  expect(combineArchive([unlinked],[result])).toHaveLength(2);
  expect(unlinked.moves).toEqual(['e4','e5']);
});
test('linked rows search both sources and use official result metadata for result filters',()=>{
  const linked={...game,ecfResultId:'official',eventName:'Personal notes',result:'0-1' as const};
  const combined=combineArchive([linked],[result]);
  expect(filterArchive(combined,'ecf',{...DEFAULT_GAME_FILTERS,query:'league',outcome:'win'})).toHaveLength(1);
  expect(filterArchive(combined,'ecf',{...DEFAULT_GAME_FILTERS,query:'personal notes'})).toHaveLength(1);
  expect(filterArchive(combined,'ecf',{...DEFAULT_GAME_FILTERS,outcome:'loss'})).toEqual([]);
});
