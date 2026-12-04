import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {buildWebSecurityHeaders} from './write-web-security-headers.mjs';
const settings={supabaseUrl:'https://project.example.test',apiUrl:'https://api.example.test'};
test('web CSP confines connections and authorizes only bundled inline scripts by hash',()=>{
 const script='window.engine = true;';
 const headers=buildWebSecurityHeaders({...settings,htmlDocuments:[`<script>${script}</script><script src="/app.js"></script>`]});
 const policy=headers.split('\n')[1];
 assert.ok(policy.includes(`'sha256-${createHash('sha256').update(script).digest('base64')}'`));
 assert.ok(policy.includes("connect-src 'self' https://project.example.test wss://project.example.test https://api.example.test"));
 assert.ok(policy.includes("frame-src blob: https://chess-results.com https://*.chess-results.com"));
 const scripts=policy.split(';').find(p=>p.includes('script-src'));
 assert.ok(!scripts.includes("'unsafe-inline'"));assert.ok(!scripts.includes("'unsafe-eval'"));
 assert.ok(headers.includes('Strict-Transport-Security'));assert.ok(headers.includes("frame-ancestors 'none'"));
});
test('production header generation rejects insecure or missing service endpoints',()=>{
 for(const apiUrl of [undefined,'http://api.example.test','https://user:secret@api.example.test','javascript:alert(1)','https://api.example.test?secret=value']){
  assert.throws(()=>buildWebSecurityHeaders({...settings,apiUrl}));
 }
});
