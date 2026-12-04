import {officialRecentForm} from './recentForm';
import {combineArchive} from './archiveModel';
import type {EcfResult} from './archiveTypes';
const result=(id:string,date:string,domain='S',colour='white',score='1-0')=>({id,played_on:date,domain,colour,result:score}) as EcfResult;
test('form includes the newest archived game even when a separate summary is stale',()=>{
 const old=Array.from({length:8},(_,i)=>result(String(i),'2026-10-20','S','white','0-1'));
 const latest=result('latest','2026-11-01','S','black','0-1');
 const results=[...old,latest];
 expect(combineArchive([],results)[0].official?.id).toBe('latest');
 expect(officialRecentForm(results,'standard').recentForm).toEqual([...Array(7).fill('loss'),'win']);
 expect(officialRecentForm(results,'standard',new Date('2026-11-01T12:00:00Z')).month.games).toBe(1);
});
test('same-day ordering matches the archive and duplicates do not occupy recent slots',()=>{
 const a=result('a','2026-11-01','S','white','0-1'),b=result('b','2026-11-01','S','black','0-1');
 expect(combineArchive([],[b,a]).map(e=>e.official!.id)).toEqual(['a','b']);
 expect(officialRecentForm([b,a,b]).recentForm).toEqual(['win','loss']);
});
test.each([['standard','S'],['rapid','R'],['blitz','B']] as const)('%s has only its own results', (name,domain)=>{
 expect(officialRecentForm([result('one','2026-10-01',domain,'black','1/2-1/2'),result('two','2026-10-02',domain==='S'?'R':'S')],name).recentForm).toEqual(['draw']);
});
