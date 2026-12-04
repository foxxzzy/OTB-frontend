import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {reconstructDataMemory} from './wasm-data.mjs';
export const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const root=fileURLToPath(new URL('../../',import.meta.url));
export async function verifyStockfish(directory=root){
 const manifest=JSON.parse(await readFile(path.join(directory,'third_party/stockfish/verification.json'),'utf8'));
 for(const asset of manifest.assets){const bytes=await readFile(path.join(directory,asset.path));if(bytes.length!==asset.bytes || digest(bytes)!==asset.sha256)throw Error('Stockfish licence/build review required: '+asset.path);}
 const js=await readFile(path.join(directory,manifest.loader),'utf8');
 if(!js.includes('Stockfish.js 18') || !js.includes('github.com/nmrugg/stockfish.js'))throw Error('Stockfish implementation notice changed');
 const generated=await readFile(path.join(directory,manifest.generated),'utf8');
 const literal=generated.match(/export const ENGINE_PAGE_HTML = ("[^\n]+");/);
 if(!literal)throw Error('Missing generated engine page');
 const html=JSON.parse(literal[1]);
 const loader=html.match(/<script id="stockfish">([\s\S]*?)<\/script>/)?.[1];
 if(loader!==js.replace(/<\/script/gi,'<\\/script'))throw Error('Generated page does not contain the verified loader');
 const embedded=html.match(/window\.__otbEngineWasm="([A-Za-z0-9+/=]+)"/)?.[1];
 if(!embedded)throw Error('Missing embedded WASM');
 const wasm=await readFile(path.join(directory,manifest.wasm));
 if(!Buffer.from(embedded,'base64').equals(wasm))throw Error('Generated engine WASM differs from reviewed input');
 const {memory,segmentCount}=reconstructDataMemory(wasm);
 const network=await readFile(path.join(directory,manifest.network.path));
 if(!memory.subarray(manifest.network.memoryOffset,manifest.network.memoryOffset+network.length).equals(network))throw Error('Embedded NNUE does not match the reviewed source network');
 return {version:manifest.engineVersion,package:manifest.packageVersion,segmentCount,network:manifest.network.name,source:manifest.sourceCommit,publication:'Pending release-specific public source link; this check is not legal approval.'};
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log('Stockfish assets, generated embedding and exact NNUE: verified.',await verifyStockfish());}catch(error){console.error(error.message);process.exitCode=1;}
}
