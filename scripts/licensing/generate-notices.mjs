import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../../',import.meta.url));
const read=async p=>readFile(path.join(root,p),'utf8');
const inventory=JSON.parse(await read('third_party/licensing/runtime-inventory.json'));
const check=process.argv.includes('--check');
const texts={};
const entries=[];
const displayNames={'@lichess-org/chessground':'Chessground','@expo-google-fonts/ibm-plex-mono':'IBM Plex Mono','@expo-google-fonts/schibsted-grotesk':'Schibsted Grotesk','react':'React','react-native':'React Native','expo':'Expo','@supabase/supabase-js':'Supabase JavaScript client','react-native-webview':'React Native WebView'};
async function textReference(file){
 const body=await read(file);
 if(body.trim().length<100)throw Error('Incomplete licence: '+file);
 const id=createHash('sha256').update(body).digest('hex');
 texts[id]=body;
 const dest='third_party/licensing/texts/'+id+'.txt';
 if(check){if(await read(dest)!==body)throw Error('Stale local notice: '+dest);}
 else await writeFile(path.join(root,dest),body);
 return id;
}
function projectUrl(repository){
 const url=typeof repository==='string'?repository:repository?.url;
 if(!url)return undefined;
 let normalized=url.replace(/^git\+/,'').replace(/^git:\/\//,'https://')
  .replace(/^git@github\.com:/,'https://github.com/').replace(/^ssh:\/\/git@github\.com\//,'https://github.com/');
 if(/^(?:github:)?[\w.-]+\/[\w.-]+$/.test(normalized))normalized='https://github.com/'+normalized.replace(/^github:/,'');
 normalized=normalized.replace(/\.git$/,'');
 try{const parsed=new URL(normalized);return parsed.protocol==='https:'&&!parsed.username&&!parsed.password?parsed.href:undefined;}catch{return undefined;}
}
await mkdir(path.join(root,'third_party/licensing/texts'),{recursive:true});
for(const item of inventory.packages){
 const pkg=JSON.parse(await read(item.location+'/package.json'));
 if(pkg.name!==item.name||pkg.version!==item.version||pkg.license!==item.spdx)throw Error('Dependency licence review required: '+item.location);
 const files=item.notices.length?item.notices.map(name=>item.location+'/'+name):[item.noticeFallback];
 if(files.some(file=>!file))throw Error('Missing licence notice: '+item.name);
 const refs=await Promise.all(files.map(textReference));
 const attribution=refs.flatMap(ref=>texts[ref].split('\n').filter(line=>/copyright|reserved font name/i.test(line))).slice(0,8).join('\n');
 entries.push({id:item.name==='@lichess-org/chessground'?'chessground':item.location.replace('node_modules/',''),name:displayNames[item.name]??item.name,
  purpose:item.name==='@lichess-org/chessground'?'Interactive chessboard':item.spdx.includes('OFL')?'Application typography':'Bundled application software',version:item.version,spdx:item.spdx,
  group:item.name==='@lichess-org/chessground'?'core':'additional',attribution:item.name==='@lichess-org/chessground'?'Chessground — Lichess team and contributors. Licensed under GPL version 3 or later.':attribution,texts:refs,projectUrl:projectUrl(item.repository),
  ...(item.noticeFallback?{noticeNote:item.noticeEvidence}:{}),
 });
}
for(const entry of [
 {id:'stockfish',name:'Stockfish',purpose:'Local chess analysis engine',version:'18 Lite · stockfish.js 18.0.8',spdx:'GPL-3.0',group:'core',attribution:'Stockfish.js © 2026 Chess.com, LLC. Stockfish: Tord Romstad, Marco Costalba, Joona Kiiski, Gary Linscott and contributors. NNUE network: Linmiao Xu (linrock).',projectUrl:'https://github.com/official-stockfish/Stockfish',implementationUrl:'https://github.com/nmrugg/stockfish.js',noticeNote:'The bundled engine is the single-threaded lite WebAssembly implementation from stockfish.js. Its embedded neural network is credited separately below.',files:['third_party/stockfish/Copying.txt','third_party/stockfish/source/AUTHORS']},
 {id:'chess-openings',name:'Lichess Chess Openings',purpose:'Opening names and ECO classification data',version:'c67912be581f',spdx:'CC0-1.0',group:'core',attribution:'Lichess chess-openings contributors. This collection is dedicated to the public domain under CC0 1.0. Credit is voluntary; no affiliation or endorsement is implied.',projectUrl:'https://github.com/lichess-org/chess-openings',files:['third_party/licensing/texts/CC0-1.0.txt']},
 {id:'cburnett',name:'Cburnett chess pieces',purpose:'Chess-piece artwork',spdx:'GPL-3.0-or-later',group:'additional',attribution:'© Colin M. L. Burnett (Cburnett). Originally offered under multiple licences, including GPL-2.0-or-later; OTB uses the GPLv3-or-later option. SVGs are extracted from Chessground CSS; the native renderer supplies a scaling viewBox.',projectUrl:'https://commons.wikimedia.org/wiki/File:Chess_plt45.svg',files:['third_party/licensing/texts/GPL-3.0.txt']},
 {id:'nnue',name:'Stockfish NNUE network',purpose:'Embedded local evaluation network',version:'nn-9067e33176e8',spdx:'CC0-1.0',group:'additional',attribution:'Network by Linmiao Xu (linrock), as credited by stockfish.js. Stockfish network uploads use the CC0 public-domain dedication.',projectUrl:'https://github.com/official-stockfish/networks',files:['third_party/stockfish/source/NNUE-CC0-1.0.txt']},
]){
 const {files,...data}=entry;entries.push({...data,texts:await Promise.all(files.map(textReference))});
}
entries.sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
// Concurrent notice reads can finish in any order; keep generated source stable.
const orderedTexts=Object.fromEntries(Object.entries(texts).sort(([a],[b])=>a.localeCompare(b)));
const output=JSON.stringify({schema:1,entries,texts:orderedTexts},null,2)+'\n';
const target='src/features/licensing/notices.generated.json';
if(check){if(await read(target)!==output)throw Error('Notices changed: run npm run licences:generate and review.');}
else await writeFile(path.join(root,target),output);
console.log(`${check?'Checked':'Generated'} ${entries.length} component notices, ${Object.keys(texts).length} complete local texts. Native build transitive notices require a separate release review.`);
