import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {verifyStockfish,digest} from './verify-stockfish.mjs';
import {reconstructDataMemory} from './wasm-data.mjs';
import {releaseProblems} from './release-check.mjs';

test('the exact shipped WASM/loader, generated page and full embedded NNUE match the reviewed manifest',async()=>{
 const result=await verifyStockfish();assert.equal(result.package,'stockfish@18.0.8');assert.equal(result.segmentCount,1484);
});
test('changing an engine asset fails closed rather than accepting an old manifest',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'otb-licence-'));
 try{
  await mkdir(path.join(dir,'third_party/stockfish'),{recursive:true});
  await writeFile(path.join(dir,'engine'),'changed');
  await writeFile(path.join(dir,'third_party/stockfish/verification.json'),JSON.stringify({assets:[{path:'engine',bytes:8,sha256:digest('original')}]}));
  await assert.rejects(verifyStockfish(dir),/review required: engine/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('WASM extraction restores zero-filled gaps and rejects unsupported/truncated data',()=>{
 const header=[0,97,115,109,1,0,0,0];
 const data=[2,0,0x41,2,0x0b,2,7,8,0,0x41,7,0x0b,1,9];
 const parsed=reconstructDataMemory(Buffer.from([...header,11,data.length,...data]));
 assert.deepEqual([...parsed.memory],[0,0,7,8,0,0,0,9]);assert.equal(parsed.segmentCount,2);
 assert.throws(()=>reconstructDataMemory(Buffer.from([...header,11,10,1])),/Truncated/);
 assert.throws(()=>reconstructDataMemory(Buffer.from([...header,11,2,1,1])),/Passive/);
});
test('pending release information blocks publication, and a generic project link is not substituted',async()=>{
 const config={frontendLicenseApproved:false,frontend:{version:null,url:null,verified:false},stockfish:{version:'18.0.8',url:null,verified:false}};
 const problems=releaseProblems(config,'1.0.0');assert.ok(problems.some(x=>x.includes('Frontend')));assert.ok(problems.some(x=>x.includes('Stockfish')));assert.ok(problems.some(x=>x.includes('Apple')));
 const approved={...config,frontendLicenseApproved:true,frontend:{version:'1.0.0',verified:true,url:'https://github.com/otb-release/frontend/releases/tag/v1.0.0'},stockfish:{version:'18.0.8',verified:true,url:'https://github.com/otb-release/frontend/releases/download/v1.0.0/stockfish-source.tar.gz'},appleDistributionReviewed:true,googleDistributionReviewed:true,nativeNoticesReviewed:true,appArtworkProvenanceApproved:true};
 assert.deepEqual(releaseProblems(approved,'1.0.0'),[]);
 assert.ok(releaseProblems(approved,'1.0.1').some(x=>x.includes('Frontend')));
 assert.ok(releaseProblems({...approved,frontend:{...approved.frontend,url:'https://example.com/source'}},'1.0.0').length);
});
test('all generated notices include real local full texts and unique ids',async()=>{
 const data=JSON.parse(await readFile(new URL('../../src/features/licensing/notices.generated.json',import.meta.url),'utf8'));
 assert.equal(new Set(data.entries.map(x=>x.id)).size,data.entries.length);
 for(const entry of data.entries){assert.ok(entry.spdx);for(const ref of entry.texts){const text=await readFile(new URL('../../third_party/licensing/texts/'+ref+'.txt',import.meta.url),'utf8');assert.equal(data.texts[ref],text);assert.equal(digest(text),ref);}}
 const core=id=>data.entries.find(x=>x.id===id);
 assert.equal(core('chessground').spdx,'GPL-3.0-or-later');assert.equal(core('stockfish').spdx,'GPL-3.0');assert.equal(core('chess-openings').spdx,'CC0-1.0');assert.match(core('cburnett').attribution,/Colin M\. L\. Burnett/);
});
