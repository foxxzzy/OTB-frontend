import {spawnSync} from 'node:child_process';
import {hardenTooling} from './harden-tooling.mjs';

// The installed version intentionally remains visible to npm audit. Accept only
// this exact advisory after checking every patched entry point's SHA-256 hash.
await hardenTooling({check:true});
const result=spawnSync(process.platform==='win32'?'npm.cmd':'npm',['audit','--json'],{encoding:'utf8'});
if(result.error)throw result.error;
const audit=JSON.parse(result.stdout);
if(!audit.metadata || audit.error || ![0,1].includes(result.status))throw new Error('Dependency advisory lookup failed');
const findings=audit.vulnerabilities ?? {};
function mitigated(name,seen=new Set()){
 if(seen.has(name))return false;
 const entry=findings[name];
 if(!entry || entry.severity!=='low' || !entry.via?.length)return false;
 const next=new Set([...seen,name]);
 return entry.via.every(via=>typeof via==='string'?mitigated(via,next):
  name==='deepmerge' && via.url==='https://github.com/advisories/GHSA-gcqx-w48m-w2h4');
}
const open=Object.keys(findings).filter(name=>!mitigated(name));
console.log('npm audit:',JSON.stringify(audit.metadata.vulnerabilities));
if(open.length){console.error('Unmitigated dependency findings:',open.join(', '));process.exitCode=1;}
else console.log('No unmitigated advisories. The known deepmerge advisory remains visible and is locally patched and verified.');
