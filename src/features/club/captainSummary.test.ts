import {captainSummary} from './captainSummary';
import type {LeagueFixture} from './fixtureTypes';
const now=Date.parse('2026-11-01T12:00:00Z');
const f=(id:string,days:number,tone:string)=>({id,status:'scheduled',starts_at:new Date(now+days*86400000).toISOString(),captainStatus:{tone}}) as LeagueFixture;
test('all teams contribute, distant action beats ready and waiting',()=>{
 expect(captainSummary([f('a',1,'ready'),f('b',40,'action'),f('c',30,'waiting')],now).tone).toBe('action');
});
test('incomplete within fourteen days is red, later waiting is amber',()=>{
 expect(captainSummary([f('a',14,'waiting')],now).tone).toBe('action');
 expect(captainSummary([f('a',15,'waiting')],now).tone).toBe('waiting');
});
test('all ready green, no active fixtures neutral; deduplicates by ID',()=>{
 expect(captainSummary([f('a',1,'ready')],now).tone).toBe('ready');
 expect(captainSummary([{...f('a',1,'action'),status:'cancelled'},f('b',-1,'action')],now).tone).toBe('neutral');
 expect(captainSummary([f('a',1,'ready'),f('a',1,'ready')],now).upcoming).toHaveLength(1);
});
test('live responsibilities expire when the fixture ends even if the cached captain status stays unchanged',()=>{
 const row={...f('live',0,'ready'),duration_minutes:60};
 expect(captainSummary([row],now+1000).tone).toBe('ready');
 expect(captainSummary([row],now+3600000).tone).toBe('neutral');
});
