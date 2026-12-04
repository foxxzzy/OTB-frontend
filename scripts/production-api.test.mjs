import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test,mock} from 'node:test';
const require=createRequire(import.meta.url);
const appConfig=require('../app.config.js');
const childProcess=require('node:child_process');

test('production builds reject missing, insecure and development API addresses before legal validation',()=>{
 const before={...process.env};
 const legal=mock.method(childProcess,'execFileSync',()=> '');
 try{
  process.env.EAS_BUILD_PROFILE='production';
  for(const address of ['', 'http://api.otb.life', 'https://localhost', 'https://10.0.0.5', 'https://[::1]',
   'https://api.local', 'https://api.invalid', 'https://example.com', 'https://api.example.com',
   'https://user:password@api.otb.life', 'https://api.otb.life/api', 'https://api.otb.life?token=secret', 'https://api.otb.life/#fragment']){
   process.env.EXPO_PUBLIC_API_URL=address;
   assert.throws(()=>appConfig({config:{}}),/Production API configuration BLOCKED/);
  }
  assert.equal(legal.mock.callCount(),0);
  process.env.EXPO_PUBLIC_API_URL='https://api.otb.life';
  appConfig({config:{}});assert.equal(legal.mock.callCount(),1);
 }finally{process.env=before;legal.mock.restore();}
});

test('local HTTP remains available to development builds',()=>{
 const before={...process.env};
 try{
  process.env.EAS_BUILD_PROFILE='development';process.env.OTB_LEGAL_RELEASE='0';
  process.env.EXPO_PUBLIC_API_URL='http://192.168.1.10:3000';
  assert.doesNotThrow(()=>appConfig({config:{}}));
 }finally{process.env=before;}
});
