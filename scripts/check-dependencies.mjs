import {spawnSync} from 'node:child_process';
import {hardenTooling} from './harden-tooling.mjs';

// Verify the existing tooling hardening, then fail on every current advisory.
await hardenTooling({check:true});
const result=spawnSync(process.platform==='win32'?'npm.cmd':'npm',['audit','--json'],{encoding:'utf8'});
if(result.error)throw result.error;
const audit=JSON.parse(result.stdout);
if(!audit.metadata || audit.error || ![0,1].includes(result.status))throw new Error('Dependency advisory lookup failed');
const findings=audit.vulnerabilities ?? {};
const open=Object.keys(findings);
console.log('npm audit:',JSON.stringify(audit.metadata.vulnerabilities));
if(open.length){console.error('Unmitigated dependency findings:',open.join(', '));process.exitCode=1;}
else console.log('No dependency advisories. Existing tooling hardening verified.');
