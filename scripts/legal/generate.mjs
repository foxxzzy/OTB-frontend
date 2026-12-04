import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {appRoot,loadLegalBundle,runtimePayload} from './model.mjs';
const bundle=await loadLegalBundle();
const {documents,publicationReady,publicationIssues}=bundle;
const output=JSON.stringify(runtimePayload(bundle),null,2)+'\n';
const target=path.join(appRoot,'src/features/legal/documents.generated.json');
if(process.argv.includes('--check')){if(await readFile(target,'utf8')!==output)throw Error('Legal app content is stale. Run npm run legal:generate and review.');}
else await writeFile(target,output);
console.log(`Legal documents ${process.argv.includes('--check')?'checked':'generated'}: ${documents.length}; ${documents.filter(doc=>doc.approved).length} approved; ${publicationReady?'public release checks complete':'public release checks incomplete'}.`);
if(process.argv.includes('--hashes'))for(const doc of documents)console.log(doc.id,doc.contentSha256);
