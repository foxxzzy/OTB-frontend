import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {verifyStockfish} from './verify-stockfish.mjs';
import {checkRuntimeExport} from './check-runtime-export.mjs';

export function releaseProblems(config, appVersion) {
 const problems=[];
 if(!config.frontendLicenseApproved)problems.push('Final frontend GPL-compatible licence has not been approved.');
 const check=(label,source,version)=>{
  let valid=false;
  try{const url=new URL(source.url);valid=url.protocol==='https:'&&!url.username&&!url.password&&!/(?:example\.|localhost|\.invalid|OWNER|REPOSITORY)/i.test(url.hostname+url.pathname);}catch{/* Unconfigured, not a real release URL. */}
  if(!source.verified||source.version!==version||!valid)problems.push(`${label}: verified public corresponding-source URL for version ${version} is required.`);
 };
 check('Frontend',config.frontend,appVersion);check('Stockfish',config.stockfish,'18.0.8');
 for(const [key,message] of Object.entries({appleDistributionReviewed:'Apple GPL/distribution review',googleDistributionReviewed:'Google GPL/distribution review',nativeNoticesReviewed:'Actual release CocoaPods/Gradle/Hermes/native notices review',appArtworkProvenanceApproved:'App icon/splash artwork rights confirmation'}))if(!config[key])problems.push(message+' is outstanding.');
 return problems;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{
  await verifyStockfish();
  const root=new URL('../../',import.meta.url);
  const config=JSON.parse(await readFile(new URL('third_party/licensing/release-source.json',root),'utf8'));
  const app=JSON.parse(await readFile(new URL('app.json',root),'utf8'));
  const problems=releaseProblems(config,app.expo.version);
  try{
   const grant=await readFile(new URL('LICENSE',root),'utf8');
   if(!grant.includes('GNU GENERAL PUBLIC LICENSE')||!grant.includes('Version 3'))problems.push('Root frontend LICENSE must contain the approved full GPLv3 text; review any changed licence proposal.');
  }catch(error){if(error.code!=='ENOENT')throw error;problems.push('Approved root frontend LICENSE text/grant has not been added.');}
  if(!process.env.OTB_LICENSING_EXPORT_DIR)problems.push('Set OTB_LICENSING_EXPORT_DIR to a fresh all-platform production export with maps and assetmap. Native archive inspection is separately required.');
  else await checkRuntimeExport(process.env.OTB_LICENSING_EXPORT_DIR);
  if(problems.length)throw Error('Release licensing BLOCKED:\n- '+problems.join('\n- '));
  console.log('Configured release licensing gates passed. Human approvals and public source availability must remain valid; this is not legal certification.');
 }catch(error){console.error(error.message);process.exitCode=1;}
}
