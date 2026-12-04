import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createRequire} from 'node:module';
import {hardenTooling} from './harden-tooling.mjs';
const require=createRequire(import.meta.url);

test('all installed deepmerge entry points have the verified mitigation',async()=>{
 assert.ok(await hardenTooling({check:true})>=1);
});
for(const entry of ['deepmerge','deepmerge/dist/umd.js']){
 const merge=require(entry);
 test(`${entry}: source and target prototype keys cannot poison returned objects`,()=>{
  const attack=JSON.parse('{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},"prototype":{"polluted":true},"safe":1}');
  for(const result of [merge(attack,{}),merge({},attack),merge({nested:attack},{nested:{ok:true}}).nested]){
   assert.equal(Object.getPrototypeOf(result),Object.prototype);assert.equal(result.polluted,undefined);
   assert.equal(Object.hasOwn(result,'constructor'),false);assert.equal(Object.hasOwn(result,'prototype'),false);assert.equal(result.safe,1);
  }
  assert.equal({}.polluted,undefined);
 });
 test(`${entry}: normal config merges, arrays, symbols and custom merging still work`,()=>{
  assert.deepEqual(merge({a:{x:1},list:[1]},{a:{y:2},list:[2]}),{a:{x:1,y:2},list:[1,2]});
  const symbol=Symbol('option');assert.equal(merge({[symbol]:1},{} )[symbol],1);
  assert.deepEqual(merge({list:[1]},{list:[2]},{arrayMerge:(_a,b)=>b}),{list:[2]});
  assert.deepEqual(merge.all([{a:1},{b:2}]),{a:1,b:2});
 });
}
