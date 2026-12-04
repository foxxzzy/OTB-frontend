import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

function httpsOrigin(value,name){
 let url;
 try{url=new URL(value);}catch{throw new Error(`${name} must be configured for the production web build`);}
 if(url.protocol!=='https:' || url.username || url.password || url.search || url.hash)throw new Error(`${name} must use HTTPS without credentials, query or fragment`);
 return url.origin;
}
export function buildWebSecurityHeaders({supabaseUrl,apiUrl,htmlDocuments=[]}){
 const supabase=httpsOrigin(supabaseUrl,'EXPO_PUBLIC_SUPABASE_URL'),api=httpsOrigin(apiUrl,'EXPO_PUBLIC_API_URL');
 const hashes=new Set();
 for(const html of htmlDocuments){
  for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
   if(!/\bsrc\s*=/i.test(match[1]))hashes.add(`'sha256-${createHash('sha256').update(match[2]).digest('base64')}'`);
  }
 }
 const policy=[
  "default-src 'self'",`script-src 'self' 'wasm-unsafe-eval' ${[...hashes].join(' ')}`.trim(),
  "style-src 'self' 'unsafe-inline'","img-src 'self' data: blob: https:","font-src 'self' data:",
  `connect-src 'self' ${supabase} ${supabase.replace('https:','wss:')} ${api}`,
  "frame-src blob: https://chess-results.com https://*.chess-results.com","worker-src 'self' blob:",
  "object-src 'none'","base-uri 'none'","form-action 'self'","frame-ancestors 'none'","upgrade-insecure-requests",
 ].join('; ');
 return `/*\n  Content-Security-Policy: ${policy}\n  Strict-Transport-Security: max-age=31536000\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(self), microphone=(), geolocation=()\n`;
}

if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const directory=path.resolve(process.argv[2] ?? 'dist');
 const index=await readFile(path.join(directory,'index.html'),'utf8');
 const generated=await readFile(new URL('../src/features/analysis/engine/webview/engineHtml.generated.ts',import.meta.url),'utf8');
 const marker='export const ENGINE_PAGE_HTML = ',start=generated.indexOf(marker);
 if(start<0)throw new Error('Build the engine before generating web security headers');
 const engine=JSON.parse(generated.slice(start+marker.length).trim().replace(/;$/,''));
 const headers=buildWebSecurityHeaders({supabaseUrl:process.env.EXPO_PUBLIC_SUPABASE_URL,apiUrl:process.env.EXPO_PUBLIC_API_URL,htmlDocuments:[index,engine]});
 await writeFile(path.join(directory,'_headers'),headers);
 console.log('Wrote web security headers with explicit API origins and bundled engine script hashes.');
}
