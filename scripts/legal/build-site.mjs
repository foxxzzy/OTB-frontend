import path from 'node:path';
import {appRoot,loadLegalBundle} from './model.mjs';
import {buildSite} from './site.mjs';
const draft=process.argv.includes('--draft');
const arg=process.argv.find(value=>value.startsWith('--out='));
const output=arg?path.resolve(arg.slice(6)):path.join(appRoot,'dist/legal'+(draft?'-draft':''));
try{const manifest=await buildSite(await loadLegalBundle(),output,{draft});console.log(`${draft?'DRAFT PREVIEW — DO NOT PUBLISH':'Approved static pages prepared; not deployed'}: ${manifest.documents.length} documents at ${output}`);}
catch(error){console.error(error.message);process.exitCode=1;}
