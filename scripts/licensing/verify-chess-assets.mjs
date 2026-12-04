import {readFile} from 'node:fs/promises';
import {digest} from './verify-stockfish.mjs';

const root=new URL('../../',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('third_party/licensing/chess-assets.json',root),'utf8'));
for(const asset of manifest.assets){
 const bytes=await readFile(new URL(asset.path,root));
 if(bytes.length!==asset.bytes||digest(bytes)!==asset.sha256)throw Error('Chess asset/source licence review required: '+asset.path);
}
console.log('Reviewed Chessground source, piece vectors and opening inputs/output fingerprints verified.');
