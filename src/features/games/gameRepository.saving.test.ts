import {insertGame} from './gameRepository';
import {supabase} from '@/lib/supabase/client';
import type {GameInput} from './gameTypes';
jest.mock('expo-crypto',()=>({randomUUID:()=> '11111111-1111-4111-8111-111111111111'}));
jest.mock('@/lib/supabase/currentUserId',()=>({getCurrentUserId:async()=> 'owner'}));
jest.mock('@/lib/supabase/client',()=>({supabase:{from:jest.fn()}}));
const input:GameInput={opponent:{kind:'player',playerId:'opponent',name:'Opponent'},colour:'white',result:'1-0',playedOn:'2026-01-01',eventName:null,round:null,timeControl:null,ratingSystem:null,playerRating:null,opponentRating:null};
test('an ambiguous manual-save retry reuses its stable ID and recovers the existing private record without another insert',async()=>{
 const rows=new Map<string,Record<string,unknown>>();const tables:string[]=[];
 jest.mocked(supabase.from).mockImplementation((table:string)=>{
  tables.push(table);let id:string|undefined;let body:Record<string,unknown>|undefined;
  const query={insert:(value:Record<string,unknown>)=>{body=value;return query;},select:()=>query,eq:(field:string,value:string)=>{if(field==='id')id=value;return query;},
   single:async()=>{if(body){if(rows.has(String(body.id)))return {data:null,error:{code:'23505'}};const row={...body,opponent:{id:'opponent',name:'Opponent',ecf_code:null,fide_id:null,created_by:'owner'},opponent_user:null,scan:null};rows.set(String(body.id),row);return {data:row,error:null};}return {data:null,error:null};},
   maybeSingle:async()=>({data:rows.get(id!),error:null})};return query as never;
 });
 const id='11111111-1111-4111-8111-111111111111';
 const first=await insertGame(input,['e4','e5'],id),retried=await insertGame(input,['e4','e5'],id);
 expect(first.id).toBe(id);expect(retried.id).toBe(id);expect(retried.moves).toEqual(['e4','e5']);expect(rows.size).toBe(1);expect(tables.every(t=>t==='games')).toBe(true);
 expect(rows.get(id)).not.toHaveProperty('visibility');expect(rows.get(id)).not.toHaveProperty('shared_club_ids');
});
