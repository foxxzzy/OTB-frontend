import type {Game,GameInput} from '@/features/games/gameTypes';
import {DEFAULT_GAME_FILTERS,filterGames,type GameFilters} from '@/features/games/filterGames';
import {getGameOutcome} from '@/features/games/gameOutcome';
import {classifyTimeControl} from '@/features/tournaments/formatTournament';
import type {EcfResult} from './archiveTypes';
export const ECF_DOMAIN_LABEL={S:'Standard',R:'Rapid',B:'Blitz'} as const;
const nameKey=(name:string)=>name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(/\s+/).sort().join(' ');
export function gameDifferences(game:Pick<Game,'playedOn'|'colour'|'result'|'timeControl'|'eventName'> & {opponent:{name:string;ecfCode:string|null}},result:EcfResult):string[]{
  const differences:string[]=[];
  if(game.playedOn!==result.played_on)differences.push(`Date: recorded ${game.playedOn}; ECF ${result.played_on}`);
  if(game.colour!==result.colour)differences.push(`Colour: recorded ${game.colour}; ECF ${result.colour}`);
  if(game.result!==result.result)differences.push(`Result: recorded ${game.result}; ECF ${result.result}`);
  if(game.opponent.ecfCode ? game.opponent.ecfCode.slice(0,6)!==result.opponent_number : nameKey(game.opponent.name)!==nameKey(result.opponent_name))differences.push(`Opponent: recorded ${game.opponent.name}; ECF ${result.opponent_name} (${result.opponent_number})`);
  const type=classifyTimeControl(game.timeControl);
  if(type && type!==ECF_DOMAIN_LABEL[result.domain])differences.push(`Time control: recorded ${type}; ECF ${ECF_DOMAIN_LABEL[result.domain]}`);
  if(game.eventName && result.event_name && nameKey(game.eventName)!==nameKey(result.event_name))differences.push(`Event: recorded ${game.eventName}; ECF ${result.event_name}`);
  return differences;
}
export function suggestedGames(games:Game[],result:EcfResult){
  return games.filter(g=>!g.ecfResultId).map(game=>{
    const sameCode=game.opponent.ecfCode?.slice(0,6)===result.opponent_number;
    if(game.opponent.ecfCode && !sameCode)return {game,score:0};
    const sameName=nameKey(game.opponent.name)===nameKey(result.opponent_name);
    const sameDate=game.playedOn===result.played_on;
    return {game,score:(sameCode?8:sameName?4:0)+(sameDate?4:0)+(game.colour===result.colour?1:0)+(game.result===result.result?1:0)};
  }).filter(item=>item.score>=8).sort((a,b)=>b.score-a.score);
}
export type ArchiveEntry={key:string;game:Game|null;official:EcfResult|null};
export function combineArchive(games:Game[],results:EcfResult[]):ArchiveEntry[]{
  const represented=new Set<string>();
  const official=results.map(r=>{const game=games.find(g=>g.ecfResultId===r.id)??null;if(game)represented.add(game.id);return {key:`ecf:${r.id}`,game,official:r};});
  return [...official,...games.filter(g=>!represented.has(g.id)).map(game=>({key:`game:${game.id}`,game,official:null}))]
    .sort((a,b)=>(b.official?.played_on??b.game!.playedOn).localeCompare(a.official?.played_on??a.game!.playedOn)||a.key.localeCompare(b.key));
}
export function filterArchive(entries:ArchiveEntry[],source:'all'|'ecf'|'unlinked',filters:GameFilters){
  return entries.filter(e=>{
    if(source==='ecf'&&!e.official&&!e.game?.ecfResultId)return false;
    if(source==='unlinked'&&(e.official||e.game?.ecfResultId))return false;
    if(!e.official)return !!e.game && filterGames([e.game],filters).length>0;
    const r=e.official!;
    if(filters.openingFamily!=='any' && (!e.game?.moves.length || !filterGames([e.game],{...DEFAULT_GAME_FILTERS,openingFamily:filters.openingFamily}).length))return false;
    if(filters.colour!=='any'&&filters.colour!==r.colour)return false;
    if(filters.outcome!=='all'&&filters.outcome!==getGameOutcome({result:r.result,colour:r.colour}))return false;
    const officialMatch=[r.opponent_name,r.opponent_number,r.event_name,r.section_name,ECF_DOMAIN_LABEL[r.domain]].join(' ').toLowerCase().includes(filters.query.trim().toLowerCase());
    return officialMatch || (!!e.game && filterGames([e.game],{...DEFAULT_GAME_FILTERS,query:filters.query}).length>0);
  });
}
