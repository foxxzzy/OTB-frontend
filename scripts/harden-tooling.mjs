// Temporary mitigation for GHSA-gcqx-w48m-w2h4 until deepmerge publishes a fix.
// Keep its installed version/advisory visible; verify exact upstream/patched bytes.
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const original='return Object.keys(target).concat(getEnumerableOwnPropertySymbols(target))';
const replacement=original+".filter(function(key) { return key !== '__proto__' && key !== 'constructor' && key !== 'prototype' })";
const hashes={
 'index.js':['12440c84957c1990ea2d5e33dc0091722dc1dc1585c6d20e0c780e568ffa9d30','a62207ddd1b7b73be66421e7b6e05b8a253c884d81167b1e8ad9c9c3a1c2c43a'],
 'dist/cjs.js':['2e5160f84a1141bd927264afe4d15766f1e6cf07daef182b37ff53fea121de7d','5c7195b807820591e6c1d965791b4c08b65b6d3a56c5e48d6f2325c25f7ea785'],
 'dist/umd.js':['f33e6596482d1fb5c7c427f8ef92f2aa849eea9223acd974176b2fb27ddbf73a','736bba973ed94f048a261dfaeffbcc0d6930714bd64fc13a9ba89200b0e93056'],
};
const digest=value=>createHash('sha256').update(value).digest('hex');
export async function hardenTooling({check=false}={}){
 const lock=JSON.parse(await readFile(path.join(root,'package-lock.json'),'utf8'));
 const copies=Object.entries(lock.packages).filter(([location])=>location.endsWith('node_modules/deepmerge'));
 for(const [location,metadata] of copies){
 if(metadata.version!=='4.3.1')throw new Error('Review the deepmerge mitigation for the new dependency version');
 for(const [name,[before,after]] of Object.entries(hashes)){
  const file=path.join(root,location,name),contents=await readFile(file,'utf8'),hash=digest(contents);
  if(hash===after)continue;
  if(check || hash!==before)throw new Error(`Deepmerge mitigation missing or dependency contents changed: ${location}/${name}`);
  const patched=contents.replace(original,replacement);
  if(digest(patched)!==after)throw new Error('Deepmerge patch verification failed');
  await writeFile(file,patched);
  }
 }
 return copies.length;
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const copies=await hardenTooling({check:process.argv.includes('--check')});
 console.log(`Verified prototype-key protection for ${copies} deepmerge tooling installation(s).`);
}
