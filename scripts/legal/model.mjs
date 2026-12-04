import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {isIP} from 'node:net';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

export const appRoot=fileURLToPath(new URL('../../',import.meta.url));
export const documentIds=['privacy','terms','children','deletion','support'];
const requiredDecisions=['lawfulBasesAndIndirectCollectionApproved','retentionAndBackupsApproved','providersRegionsAndTransfersVerified','clubResponsibilitiesApproved','childrenAndMinorTermsReviewed','rightsAndComplaintsProcessOperational','supportAndAssistedDeletionOperational','deployedPrivacyControlsVerified','termsReportingAndEnforcementApproved'];
const expectedPaths={privacy:'/privacy',terms:'/terms',children:'/privacy/children',deletion:'/delete-account',support:'/support'};
export const sha256=value=>createHash('sha256').update(value).digest('hex');
export const slug=text=>text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const validDate=date=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
const dateLabel=value=>new Date(value+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
export function safePublicBase(value){
 try{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||/(?:localhost|\.invalid|\.test|\.localhost|\.example|example\.(?:com|org|net)|OWNER|REPOSITORY|YOUR[-_])/i.test(url.hostname+url.pathname)||isIP(url.hostname.replace(/^\[|\]$/g,'')))return undefined;return url.href.replace(/\/$/,'');}catch{return undefined;}
}
export function inline(text){
 const pattern=/\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^\s)]+)\)/g;
 const nodes=[];let start=0;
 for(const match of text.matchAll(pattern)){
  if(match.index>start)nodes.push({type:'text',text:text.slice(start,match.index)});
  const strongLink=match[2]?.startsWith('**')&&match[2]?.endsWith('**');
  nodes.push(match[1]?{type:'strong',text:match[1]}:{type:'link',text:strongLink?match[2].slice(2,-2):match[2],href:match[3],...(strongLink?{strong:true}:{})});start=match.index+match[0].length;
 }
 if(start<text.length)nodes.push({type:'text',text:text.slice(start)});
 return nodes;
}
export function parseMarkdown(source){
 const lines=source.replace(/\r\n/g,'\n').trim().split('\n');
 if(!lines[0]?.startsWith('# '))throw Error('Legal document must start with one title.');
 const title=lines.shift().slice(2),blocks=[],anchors=new Set(['top']);let i=0;
 while(i<lines.length){
  const line=lines[i].trim();if(!line){i++;continue;}
  const heading=line.match(/^(#{1,3}) (.+)$/);
  if(heading){const id=slug(heading[2]);if(anchors.has(id))throw Error('Duplicate legal anchor: '+id);anchors.add(id);blocks.push({type:'heading',level:Math.max(2,heading[1].length),text:heading[2],id});i++;continue;}
  if(line.startsWith('|')&&/^\|[\s:|\-]+\|$/.test(lines[i+1]?.trim()??'')){
   const cells=line=>{if(!line.trim().endsWith('|'))throw Error('Legal tables require a trailing pipe; no cell may be silently omitted.');return line.trim().split('|').slice(1,-1).map(value=>inline(value.trim()));};
   const headers=cells(line);i+=2;const rows=[];
   while(i<lines.length&&lines[i].trim().startsWith('|')){const row=cells(lines[i++]);if(row.length!==headers.length)throw Error('Mismatched legal table columns.');rows.push(row);}
   blocks.push({type:'table',headers,rows});continue;
  }
  const item=line.match(/^(-|\d+\.) (.+)$/);
  if(item){const ordered=item[1]!=='-',start=ordered?Number.parseInt(item[1]):1,items=[];
   while(i<lines.length){const next=lines[i].trim().match(/^(-|\d+\.) (.+)$/);if(!next||(next[1]!=='-')!==ordered)break;items.push(inline(next[2]));i++;}
   blocks.push({type:'list',ordered,start,items});continue;
  }
  const paragraph=[line];i++;
  while(i<lines.length&&lines[i].trim()&&!/^(?:#{1,3} |\||- |\d+\. )/.test(lines[i].trim()))paragraph.push(lines[i++].trim());
  blocks.push({type:'paragraph',children:inline(paragraph.join(' '))});
 }
 return {title,blocks};
}
export function inlineGroups(block){
 if(block.type==='paragraph')return [block.children];
 if(block.type==='list')return block.items;
 if(block.type==='table')return [...block.headers,...block.rows.flat()];
 return [];
}
export function contentHash(doc,config,contact){
 const {id,path,version,effectiveDate,title,blocks}=doc;
 return sha256(JSON.stringify({id,path,version,effectiveDate,preparedOn:config.preparedOn,title,blocks,contact,operatorName:config.operatorName,operatorContactDetails:config.operatorContactDetails,publicBaseUrl:config.publicBaseUrl,decisions:config.decisions}));
}
export function runtimePayload(bundle){
 return {documents:bundle.documents,publicationReady:bundle.publicationReady,publicationIssues:bundle.publicationIssues,publicBaseUrl:bundle.config.publicBaseUrl};
}
export async function assertCurrentAppBundle(bundle,root=appRoot){
 const actual=await readFile(path.join(root,'src/features/legal/documents.generated.json'),'utf8');
 if(actual!==JSON.stringify(runtimePayload(bundle),null,2)+'\n')throw Error('Legal app content is stale. Run npm run legal:generate and review.');
}
export function compileDocument(id,source,meta,config,contact){
 const tokens={supportEmail:contact.supportEmail,operatorName:config.operatorName||'[OWNER ACTION REQUIRED: Supply the legal operator/controller name]',operatorContactDetails:config.operatorContactDetails||'[OWNER ACTION REQUIRED: Supply the applicable business/contact disclosures]'};
 const expanded=source.replace(/\{\{(\w+)\}\}/g,(_match,key)=>{if(!(key in tokens))throw Error('Unknown legal template token: '+key);return tokens[key];});
 const parsed=parseMarkdown(expanded);
 const contentSha256=contentHash({id,path:meta.path,version:meta.version,effectiveDate:meta.effectiveDate,...parsed},config,contact);
 const approved=meta.approved===true&&meta.approvedSha256===contentSha256&&!expanded.includes('[OWNER ACTION REQUIRED:');
 const metadata=`Version ${meta.version} · ${meta.effectiveDate&&validDate(meta.effectiveDate)?'Effective '+dateLabel(meta.effectiveDate):'Prepared '+dateLabel(config.preparedOn)+' · Not yet effective'}`;
 return {id,path:meta.path,...parsed,version:meta.version,effectiveDate:meta.effectiveDate,metadata,approved,contentSha256};
}
export function publicationProblems(config,contact,documents){
 const issues=[];
 if(!contact.supportEmail||!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(contact.supportEmail))issues.push('A real support email is required.');
 for(const key of ['operatorName','operatorContactDetails'])if(typeof config[key]!=='string'||!config[key].trim()||/OWNER ACTION REQUIRED|TBC|TODO|TBD/i.test(config[key]))issues.push('Owner must supply '+key+'.');
 if(!safePublicBase(config.publicBaseUrl))issues.push('A real public HTTPS base URL is required; no example/development URL is accepted.');
 for(const key of requiredDecisions)if(config.decisions?.[key]!==true)issues.push('Owner decision/process outstanding: '+key+'.');
 for(const id of documentIds){
  const doc=documents.find(item=>item.id===id),meta=config.documents?.[id];
  if(!doc||!meta){issues.push('Missing required document: '+id);continue;}
  if(meta.path!==expectedPaths[id])issues.push('Required public route changed: '+id+'.');
  if(!validDate(meta.effectiveDate))issues.push(id+': choose an approved effective date.');
  if(!meta.version||/draft|OWNER ACTION REQUIRED|TBC|TODO|TBD/i.test(meta.version))issues.push(id+': approve a final identifiable version.');
  if(!doc.approved||contentHash(doc,config,contact)!==meta.approvedSha256||doc.contentSha256!==meta.approvedSha256||doc.version!==meta.version||doc.effectiveDate!==meta.effectiveDate)issues.push(id+': content/version/configuration is unapproved or changed since approval.');
  if(JSON.stringify(doc.blocks).includes('[OWNER ACTION REQUIRED:')||JSON.stringify(doc.blocks).includes('{{'))issues.push(id+': unfinished owner actions/template markers.');
  if(JSON.stringify(doc.blocks).includes('Proposed lawful basis')||JSON.stringify(doc.blocks).includes('proposed bases for review'))issues.push(id+': replace proposed processing bases with the approved public explanation.');
 }
 return issues;
}
function validateLinks(documents,contact){
 for(const doc of documents){for(const block of doc.blocks)for(const nodes of inlineGroups(block))for(const node of nodes){if(node.type!=='link')continue;
  const href=node.href;
  if(href.startsWith('mailto:')){if(href.split('?')[0]!=='mailto:'+contact.supportEmail)throw Error('Unconfigured email link in '+doc.id);continue;}
  if(href.startsWith('#')||href.startsWith('/')){
   const [target,anchor]=href.split('#');const other=target?documents.find(item=>item.path===target):doc;
   if(!other||anchor&&!['top',...other.blocks.filter(block=>block.type==='heading').map(block=>block.id)].includes(anchor))throw Error('Broken internal legal link: '+href);continue;
  }
  if(!safePublicBase(href))throw Error('Unsafe or placeholder legal link: '+href);
 }}
}
export async function loadLegalBundle(root=appRoot){
 const read=async file=>JSON.parse(await readFile(path.join(root,file),'utf8'));
 const config=await read('legal/publication.json'),contact=await read('src/config/contact.json');
 if(!validDate(config.preparedOn))throw Error('Choose a valid legal draft preparation date.');
 const documents=[];
 for(const id of documentIds){const meta=config.documents[id];if(!meta||!meta.file||path.basename(meta.file)!==meta.file)throw Error('Missing/unsafe legal source: '+id);if(meta.path!==expectedPaths[id])throw Error('Unsupported legal page path: '+id);const source=await readFile(path.join(root,'legal',meta.file),'utf8');documents.push(compileDocument(id,source,meta,config,contact));}
 validateLinks(documents,contact);
 const issues=publicationProblems(config,contact,documents);
 return {config,contact,documents,publicationReady:issues.length===0,publicationIssues:issues};
}
export function assertPublishable(bundle){const issues=publicationProblems(bundle.config,bundle.contact,bundle.documents);if(issues.length)throw Error('Legal publication/release BLOCKED:\n- '+issues.join('\n- '));}
