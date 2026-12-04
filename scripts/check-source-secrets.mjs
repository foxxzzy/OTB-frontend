// High-confidence pre-commit/CI guard. Prints locations only, never matched values.
import {execFileSync} from 'node:child_process';
import {readFile,stat} from 'node:fs/promises';
let names;
try{names=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);}
catch{console.error('Unable to list versionable files for the secret scan.');process.exit(1);}
const patterns=[
 ['private key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
 ['Supabase secret',/sb_secret_[A-Za-z0-9_-]{16,}/],
 ['GitHub credential',/(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})/],
 ['AWS access key',/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
 ['Stripe live secret',/sk_live_[A-Za-z0-9]{20,}/],
];
let failures=0;
for(const name of names){
 if(/(?:^|\/)\.env(?:\..+)?$/.test(name) && !name.endsWith('/.env.example') && name!=='.env.example'){
  console.error(`${name}: environment file must not be tracked`);failures++;continue;
 }
 let data;
 try{if((await stat(name)).size>4_000_000)continue;data=await readFile(name);}catch(error){if(error.code==='ENOENT')continue;throw error;}
 if(data.includes(0))continue;
 const text=data.toString('utf8');
 for(const [label,pattern] of patterns){if(pattern.test(text)){console.error(`${name}: possible ${label}`);failures++;}}
 for(const match of text.matchAll(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g)){
  try{if(JSON.parse(Buffer.from(match[0].split('.')[1],'base64url').toString()).role==='service_role'){
   console.error(`${name}: service-role JWT must not be tracked`);failures++;
  }}catch{/* Not a JWT. */}
 }
}
if(failures)process.exitCode=1;else console.log(`Checked ${names.length} versionable paths; no high-confidence privileged secrets found.`);
