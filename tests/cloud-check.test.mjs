import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectCloudBudget} from '../v2-f/cloud-check.mjs';
const budget={months:{'2026-12':{rows:[{id:'fictional',kind:'expense',plan:20}]}},rules:{}};
function fake(remote){const calls=[];return {calls,signIn:async()=>{calls.push('authenticate');return {access_token:'temporary-fictional-token'};},load:async()=>{calls.push('read');return structuredClone(remote);},signOut:async()=>{calls.push('revoke-temporary-session');},write:()=>assert.fail('A read-only check must never write')};}
test('Read-only cloud check compares saved content without mutating either budget',async()=>{
 const local=structuredClone(budget),before=JSON.stringify(local),cloud=fake({revision:9,budget});
 const r=await inspectCloudBudget({cloud,email:'fictional@example.com',password:'fictional',local});
 assert.equal(r.matches,true);assert.equal(r.revision,9);assert.equal(r.online.entries,1);assert.equal(JSON.stringify(local),before);assert.deepEqual(cloud.calls,['authenticate','read','revoke-temporary-session']);
});
test('Divergent, absent and failed reads never upload or replace a copy',async()=>{
 const cloud=fake({revision:10,budget});const r=await inspectCloudBudget({cloud,local:{months:{}}});assert.equal(r.matches,false);assert.equal(r.exists,true);
 const empty=fake(null);assert.equal((await inspectCloudBudget({cloud:empty,local:budget})).exists,false);
 const failed=fake(null);failed.load=async()=>{throw Error('offline');};await assert.rejects(inspectCloudBudget({cloud:failed,local:budget}));assert.equal(failed.calls.at(-1),'revoke-temporary-session');
});
