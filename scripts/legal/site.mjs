import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {assertPublishable,safePublicBase,sha256} from './model.mjs';

export const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const style=`:root{color-scheme:light;--paper:#F4F2EC;--ink:#22282D;--muted:#666B6F;--copper:#985D42}*{box-sizing:border-box}html{scroll-behavior:auto}body{margin:0;background:var(--paper);color:var(--ink);font:1rem/1.7 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}header,main,footer{max-width:52rem;margin:auto;padding:1.25rem}header nav,footer nav{display:flex;flex-wrap:wrap;gap:.5rem 1rem}a{color:var(--copper);text-underline-offset:.2em;overflow-wrap:anywhere}a:focus-visible{outline:3px solid var(--copper);outline-offset:4px}nav a{padding:.4rem 0}main{padding-top:0}h1{font-size:clamp(1.7rem,5vw,2.5rem);line-height:1.2}h2{font-size:1.3rem;line-height:1.4;margin-top:2rem}h3{font-size:1.1rem}p,li,td{overflow-wrap:anywhere}li{margin:.6rem 0}.metadata,footer{color:var(--muted)}.draft{padding:1rem;border-left:4px solid var(--copper);background:#eee7df}table{border-collapse:collapse;width:100%;font-size:.92rem}th,td{vertical-align:top;border-bottom:1px solid #d8d6d1;text-align:left;padding:.65rem;min-width:10rem}.table-wrap{overflow-x:auto}footer{padding-bottom:3rem}hr{border:0;border-top:1px solid #d8d6d1}@media(min-width:44rem){header,main,footer{padding:1.5rem 2rem}}`;
export function localHref(href,base){
 if(!href.startsWith('/'))return href;
 const [pathname,anchor]=href.split('#');
 return `${base?new URL(base).pathname.replace(/\/$/,''):''}${pathname}/`+(anchor?'#'+anchor:'');
}
function renderInline(nodes,base){return nodes.map(node=>{
 if(node.type==='strong')return '<strong>'+escapeHtml(node.text)+'</strong>';
 if(node.type==='link'){const href=localHref(node.href,base);return `<a href="${escapeHtml(href)}"${href.startsWith('https:')?' rel="noopener noreferrer"':''}>${node.strong?'<strong>':''}${escapeHtml(node.text)}${node.strong?'</strong>':''}</a>`;}
 return escapeHtml(node.text);
}).join('');}
export function renderBlocks(blocks,base){return blocks.map(block=>{
 if(block.type==='heading')return `<h${block.level} id="${escapeHtml(block.id)}">${escapeHtml(block.text)}</h${block.level}>`;
 if(block.type==='paragraph')return '<p>'+renderInline(block.children,base)+'</p>';
 if(block.type==='list'){const tag=block.ordered?'ol':'ul';return `<${tag}${block.ordered?' start="'+block.start+'"':''}>`+block.items.map(item=>'<li>'+renderInline(item,base)+'</li>').join('')+`</${tag}>`;}
 return '<div class="table-wrap" role="region" aria-label="Processing purposes and lawful bases" tabindex="0"><table><thead><tr>'+block.headers.map(cell=>'<th scope="col">'+renderInline(cell,base)+'</th>').join('')+'</tr></thead><tbody>'+block.rows.map(row=>'<tr>'+row.map(cell=>'<td>'+renderInline(cell,base)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}).join('\n');}
export function documentHtml(bundle,doc,{draft=false}={}){
 const base=safePublicBase(bundle.config.publicBaseUrl);
 const nav=bundle.documents.map(item=>`<a href="${escapeHtml(localHref(item.path,base))}">${escapeHtml(item.title)}</a>`).join(' ');
 const canonical=!draft&&base?`<link rel="canonical" href="${escapeHtml(base+doc.path+'/')}">`:'';
 return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">${draft?'<meta name="robots" content="noindex,nofollow">':''}<title>${escapeHtml(doc.title)}</title>${canonical}<style>${style}</style></head><body><header><a href="#content">Skip to document</a><nav aria-label="OTB legal pages">${nav}</nav></header><main id="content" data-document-sha256="${doc.contentSha256}"><div id="top"></div>${draft&&!doc.approved?'<p class="draft"><strong>Draft preview — not approved or in force.</strong> Owner decisions remain. Do not publish this preview or treat it as accepted terms.</p>':''}<h1>${escapeHtml(doc.title)}</h1><p class="metadata">${escapeHtml(doc.metadata)}</p>${renderBlocks(doc.blocks,base)}</main><footer><hr><p>Contact <a href="mailto:${escapeHtml(bundle.contact.supportEmail)}">${escapeHtml(bundle.contact.supportEmail)}</a></p><nav aria-label="Document links">${nav}</nav></footer></body></html>`;
}
export async function buildSite(bundle,output,{draft=false}={}){
 // Validate BEFORE creating an output directory or writing publishable files.
 if(!draft)assertPublishable(bundle);
 const manifest={draft,documents:[]};
 for(const doc of bundle.documents){
  const directory=path.join(output,...doc.path.split('/').filter(Boolean));await mkdir(directory,{recursive:true});
  const html=documentHtml(bundle,doc,{draft});await writeFile(path.join(directory,'index.html'),html);
  manifest.documents.push({id:doc.id,path:doc.path,version:doc.version,effectiveDate:doc.effectiveDate,sourceSha256:doc.contentSha256,htmlSha256:sha256(html)});
 }
 // The index is informational too; it performs no redirect or script execution.
 const doc=bundle.documents.find(doc=>doc.id==='support');
 await writeFile(path.join(output,'index.html'),documentHtml(bundle,doc,{draft}));
 await writeFile(path.join(output,'legal-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 await writeFile(path.join(output,'.nojekyll'),'');
 return manifest;
}
