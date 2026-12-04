import type {EcfResult} from './archiveTypes';
import type {EcfTimeControl} from './ecfTypes';
import {getGameOutcome} from '../games/gameOutcome';

/** Same durable results and date/id ordering as the Games archive; no summary copy. */
export function officialRecentForm(results:EcfResult[],domain?:EcfTimeControl,now=new Date()) {
  const selected=domain?({standard:'S',rapid:'R',blitz:'B'} as const)[domain]:null;
  const ordered=[...new Map(results.filter(r=>!selected || r.domain===selected).map(r=>[r.id,r])).values()]
    .sort((a,b)=>b.played_on.localeCompare(a.played_on)||a.id.localeCompare(b.id));
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit'}).formatToParts(now);
  const monthKey=`${parts.find(p=>p.type==='year')!.value}-${parts.find(p=>p.type==='month')!.value}`;
  const monthResults=ordered.filter(r=>r.played_on.startsWith(monthKey)).map(getGameOutcome);
  return {recentForm:ordered.slice(0,8).map(getGameOutcome).reverse(),month:{games:monthResults.length,wins:monthResults.filter(r=>r==='win').length,draws:monthResults.filter(r=>r==='draw').length,losses:monthResults.filter(r=>r==='loss').length}};
}
