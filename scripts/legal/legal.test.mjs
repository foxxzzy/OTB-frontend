import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,writeFile,rm,stat,copyFile} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {appRoot,documentIds,loadLegalBundle,runtimePayload,assertPublishable,assertCurrentAppBundle,parseMarkdown,safePublicBase,inlineGroups} from './model.mjs';
import {buildSite,documentHtml,escapeHtml} from './site.mjs';
const json=async file=>JSON.parse(await readFile(file,'utf8'));
const actual=await loadLegalBundle();
async function fixture(){
 const root=await mkdtemp(path.join(tmpdir(),'otb-legal-synthetic-'));
 for(const folder of ['legal','src/config','src/features/legal'])await mkdir(path.join(root,folder),{recursive:true});
 const config=structuredClone(actual.config);
 Object.assign(config,{operatorName:'Synthetic operator for unit tests',operatorContactDetails:'Synthetic disclosure for unit tests only',publicBaseUrl:'https://legal-fixture.pages.dev/otb-legal'});
 for(const key of Object.keys(config.decisions))config.decisions[key]=true;
 for(const id of documentIds){const meta=config.documents[id];Object.assign(meta,{version:'test-1',effectiveDate:'2026-11-12',approved:false,approvedSha256:null});
  await writeFile(path.join(root,'legal',meta.file),`# Synthetic ${id}\n\n## Contact\n\nUse [privacy](/privacy#contact) or [email](mailto:{{supportEmail}}).\n\n- A **readable** item.\n\n| Purpose | Data | Basis |\n|---|---|---|\n| Test only | Synthetic information | Unit test fixture |\n`);
 }
 const configPath=path.join(root,'legal/publication.json');
 await writeFile(configPath,JSON.stringify(config));await writeFile(path.join(root,'src/config/contact.json'),JSON.stringify(actual.contact));
 const initial=await loadLegalBundle(root);
 for(const doc of initial.documents)Object.assign(config.documents[doc.id],{approved:true,approvedSha256:doc.contentSha256});
 await writeFile(configPath,JSON.stringify(config));
 const bundle=await loadLegalBundle(root);
 await writeFile(path.join(root,'src/features/legal/documents.generated.json'),JSON.stringify(runtimePayload(bundle),null,2)+'\n');
 return {root,bundle,config};
}

test('real Markdown, native payload, versions and local preview HTML have identical maintained content',async()=>{
 assert.deepEqual(actual.documents.map(doc=>doc.id),documentIds);
 await assertCurrentAppBundle(actual);
 for(const doc of actual.documents){
  const html=documentHtml(actual,doc,{draft:true});assert.ok(html.includes(doc.contentSha256));assert.ok(html.includes(doc.metadata));
  for(const block of doc.blocks)for(const nodes of inlineGroups(block))for(const node of nodes)assert.ok(html.includes(escapeHtml(node.text)),`${doc.id}: missing source text ${node.text.slice(0,60)}`);
  assert.equal(html.includes('Draft preview'),!doc.approved);assert.ok(doc.metadata.includes(doc.effectiveDate?'Effective ':'Not yet effective'));
 }
});
test('missing operator decisions cannot be published, and strict build writes nothing',async()=>{
 const unapproved=structuredClone(actual);unapproved.config.operatorName=null;
 assert.throws(()=>assertPublishable(unapproved),/Legal publication\/release BLOCKED/);
 const root=await mkdtemp(path.join(tmpdir(),'otb-legal-reject-'));const output=path.join(root,'not-created');
 try{await assert.rejects(buildSite(unapproved,output),/BLOCKED/);await assert.rejects(stat(output),{code:'ENOENT'});}finally{await rm(root,{recursive:true,force:true});}
});
test('an approved synthetic source builds every public route without auth, forms, remote assets or tracking',async()=>{
 const {root,bundle}=await fixture();
 try{
  assert.equal(bundle.publicationReady,true);assertPublishable(bundle);await assertCurrentAppBundle(bundle,root);
  const output=path.join(root,'site');const manifest=await buildSite(bundle,output);
  assert.equal(manifest.documents.length,5);assert.equal(manifest.draft,false);
  const app=runtimePayload(bundle);
  for(const doc of app.documents){
   const html=await readFile(path.join(output,doc.path,'index.html'),'utf8');
   assert.match(html,/lang="en-GB"/);assert.match(html,/name="viewport"/);assert.ok(html.includes('/otb-legal/privacy/'));assert.ok(html.includes('/otb-legal/privacy/#contact'));
   assert.ok(html.includes(`href="mailto:${bundle.contact.supportEmail}"`));assert.ok(html.includes(doc.metadata));assert.ok(html.includes(doc.contentSha256));
   assert.doesNotMatch(html,/<script\b|<form\b|<iframe\b|<img\b|document\.cookie|localStorage|posthog|google-analytics/i);
   assert.doesNotMatch(html,/OWNER ACTION REQUIRED|Not yet effective|Draft preview/);
   assert.equal(manifest.documents.find(row=>row.id===doc.id).sourceSha256,doc.contentSha256);
  }
 }finally{await rm(root,{recursive:true,force:true});}
});
test('source, contact, decision, version and effective-date changes invalidate approval',async()=>{
 const {root,bundle,config}=await fixture();
 try{
  const changed=structuredClone(bundle);changed.documents[0].blocks.push({type:'paragraph',children:[{type:'text',text:'Unreviewed new wording'}]});assert.throws(()=>assertPublishable(changed),/unapproved or changed/);
  for(const update of [
   {...config,operatorName:'Changed operator'},
   {...config,decisions:{...config.decisions,retentionAndBackupsApproved:false}},
   {...config,documents:{...config.documents,privacy:{...config.documents.privacy,effectiveDate:'2026-02-30'}}},
   {...config,documents:{...config.documents,terms:{...config.documents.terms,version:'test-2'}}},
  ]){await writeFile(path.join(root,'legal/publication.json'),JSON.stringify(update));const next=await loadLegalBundle(root);assert.throws(()=>assertPublishable(next),/BLOCKED/);}
  const contactChanged={...bundle,contact:{supportEmail:'different@ico.org.uk'}};assert.throws(()=>assertPublishable(contactChanged),/changed/);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('stale/edited generated app content cannot pass release validation',async()=>{
 const {root,bundle}=await fixture();
 try{await writeFile(path.join(root,'src/features/legal/documents.generated.json'),'{}');await assert.rejects(assertCurrentAppBundle(bundle,root),/stale/);}finally{await rm(root,{recursive:true,force:true});}
});
test('unsafe links, wrong email destinations and broken internal anchors are rejected at generation',async()=>{
 const {root,config}=await fixture();
 try{
  for(const href of ['javascript:alert','mailto:wrong@ico.org.uk','https://example.com/privacy','/privacy#missing-anchor']){
   await writeFile(path.join(root,'legal',config.documents.support.file),`# Bad link\n\n[Bad](${href})`);
   await assert.rejects(loadLegalBundle(root),/legal link|email link/);
  }
  config.documents.support.path='/../../escape';await writeFile(path.join(root,'legal/publication.json'),JSON.stringify(config));
  await assert.rejects(loadLegalBundle(root),/Unsupported legal page path/);
 }finally{await rm(root,{recursive:true,force:true});}
 for(const url of [null,'http://ico.org.uk','https://example.com','https://test.invalid','https://site.test','https://localhost','https://127.0.0.1','https://user:password@ico.org.uk'])assert.equal(safePublicBase(url),undefined);
});
test('literal HTML is escaped and simple headings, lists, emphasis and tables remain readable',()=>{
 const parsed=parseMarkdown('# Title\n\n## Details\n\n<script>not executed</script>\n\n1. **First**\n2. Second\n\n| Purpose | Data |\n|---|---|\n| One | Two |');
 assert.deepEqual(parsed.blocks.map(block=>block.type),['heading','paragraph','list','table']);
 assert.throws(()=>parseMarkdown('# Title\n\n| Purpose | Data\n|---|---|\n| One | Two |'),/trailing pipe/);
 const html=documentHtml(actual,{...actual.documents[0],...parsed},{draft:true});assert.ok(html.includes('&lt;script&gt;not executed&lt;/script&gt;'));assert.doesNotMatch(html,/<script>/);assert.match(html,/<strong>First<\/strong>/);assert.match(html,/<ol start="1">/);
});
test('production EAS permits approved synthetic content but blocks incomplete content; development still works',async()=>{
 const {root,config}=await fixture();
 try{
  await mkdir(path.join(root,'scripts/legal'),{recursive:true});
  for(const file of ['model.mjs','validate-release.mjs'])await copyFile(path.join(appRoot,'scripts/legal',file),path.join(root,'scripts/legal',file));
  await copyFile(path.join(appRoot,'app.config.js'),path.join(root,'app.config.js'));
  const childEnv={...process.env,EXPO_PUBLIC_API_URL:'https://api-fixture.pages.dev'};delete childEnv.NODE_TEST_CONTEXT;
  const run=profile=>spawnSync(process.execPath,['-e','require("./app.config.js")({config:{}})'],{cwd:root,env:{...childEnv,EAS_BUILD_PROFILE:profile,OTB_LEGAL_RELEASE:'0'},encoding:'utf8',timeout:15000});
  const approved=run('production');assert.equal(approved.status,0,approved.stderr);
  config.operatorName=null;await writeFile(path.join(root,'legal/publication.json'),JSON.stringify(config));
  const incomplete=await loadLegalBundle(root);await writeFile(path.join(root,'src/features/legal/documents.generated.json'),JSON.stringify(runtimePayload(incomplete),null,2)+'\n');
  const draft=run('development');assert.equal(draft.status,0,draft.stderr);
  const release=run('production');assert.notEqual(release.status,0);assert.match(release.stderr,/Legal publication\/release BLOCKED/);
 }finally{await rm(root,{recursive:true,force:true});}
});
test('no analytics/advertising dependency was introduced and contact configuration is shared',async()=>{
 const pkg=await json(path.join(appRoot,'package.json'));
 assert.ok(!Object.keys(pkg.dependencies).some(name=>/posthog|amplitude|mixpanel|analytics|appsflyer|admob/i.test(name)));
 const config=await json(path.join(appRoot,'src/config/contact.json'));assert.equal(config.supportEmail,actual.contact.supportEmail);
});

test('the three replacement documents are owner-approved, dated and free of superseded draft copy',()=>{
 for(const id of ['privacy','terms','children']){
  const doc=actual.documents.find(doc=>doc.id===id);
  assert.equal(doc.approved,true);assert.equal(doc.effectiveDate,'2026-11-12');assert.equal(doc.version,'2026-11-12');
  const text=JSON.stringify(doc.blocks);assert.match(text,/Last updated: 12 November 2026/);assert.doesNotMatch(text,/OWNER ACTION REQUIRED|TODO|TBD|Draft|proposed bases for review|Who operates OTB/);
  const html=documentHtml(actual,doc,{draft:true});assert.doesNotMatch(html,/class="draft"|Draft preview/);
 }
 assert.equal(actual.config.operatorName,'Ethan Fox');
 const privacy=actual.documents.find(doc=>doc.id==='privacy'),children=actual.documents.find(doc=>doc.id==='children');
 const links=doc=>doc.blocks.flatMap(inlineGroups).flat().filter(node=>node.type==='link');
 assert.ok(links(privacy).some(node=>node.text==='Junior Privacy Guide'&&node.href==='/privacy/children'&&node.strong));
 assert.ok(links(children).some(node=>node.text==='Privacy Policy'&&node.href==='/privacy'));
 assert.ok(children.blocks.some(block=>block.type==='heading'&&block.text==='Your Privacy on OTB'&&block.level===2));
 // Approved copy does not assert that unverified operational arrangements or hosting are complete.
 assert.equal(actual.config.decisions.providersRegionsAndTransfersVerified,false);
 assert.equal(actual.publicationReady,false);
});
