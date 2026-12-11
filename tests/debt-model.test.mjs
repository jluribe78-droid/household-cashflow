import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank} from '../v2-d/model.mjs';
import {restoreBudget,recordBalance,debtSummary,parseDebtSnapshot,mergeDebtSnapshot} from '../v2-f/debt-model.mjs';
const account=(overrides={})=>({id:'fictional-a',name:'Example card',currency:'USD',type:'Credit card',balance:400,minimum:25,minimumCurrency:'USD',minimumEstimated:false,apr:19.5,limit:1000,asOf:'2026-10-21',dueDate:'',note:'',paymentMethod:'',archived:false,sourceKey:'example-row-a',history:[{date:'2026-10-21',balance:400,source:'import'}],...overrides});
test('Optional debt accounts round-trip in existing backups without changing the ledger',()=>{
 const old=blank();assert.deepEqual(restoreBudget(structuredClone(old)),old);
 const budget={...old,debtAccounts:[account()]};assert.deepEqual(restoreBudget(JSON.parse(JSON.stringify(budget))),budget);
 assert.deepEqual(restoreBudget(JSON.parse(JSON.stringify(budget))).months,old.months);
 assert.throws(()=>restoreBudget({...old,debtAccounts:[account(),account()]}),/Duplicate/);
});
test('Native balances and payment currencies total independently; unknown, archived and credit balances stay truthful',()=>{
 const result=debtSummary([account(),account({id:'cop',currency:'COP',balance:150000,minimum:40}),account({id:'unknown',balance:null,minimum:null}),account({id:'credit',balance:-10,minimum:0}),account({id:'archived',balance:999,archived:true})]);
 assert.equal(result.USD.balance,400);assert.equal(result.COP.balance,150000);assert.equal(result.USD.minimum,65);assert.equal(result.COP.minimum,0);assert.equal(result.USD.unknown,1);assert.equal(result.USD.minimumUnknown,1);
});
test('Backdated snapshots preserve current balance; same-date updates replace history',()=>{
 const original=account();const updated=recordBalance(original,350,'2026-12-11');
 const backdated=recordBalance(updated,390,'2026-11-02');assert.equal(backdated.balance,350);assert.equal(backdated.asOf,'2026-12-11');assert.equal(backdated.history.length,3);
 const corrected=recordBalance(backdated,340,'2026-12-11');assert.equal(corrected.balance,340);assert.equal(corrected.history.length,3);assert.equal(original.balance,400);
 assert.throws(()=>recordBalance(original,2,'2026-02-30'));
});
test('Snapshot import validates data and keeps newer manual balances when imported again',()=>{
 const snapshot={format:'household-debt-snapshot',version:1,accounts:[account()]};assert.equal(parseDebtSnapshot(snapshot).length,1);
 const newer=recordBalance(account(),350,'2026-12-11');const merged=mergeDebtSnapshot([newer],snapshot.accounts);assert.equal(merged.skipped,1);assert.equal(merged.accounts[0].balance,350);
 assert.equal(mergeDebtSnapshot([],snapshot.accounts).added,1);
 assert.throws(()=>parseDebtSnapshot({...snapshot,accounts:[account({apr:'invalid'})]}));
 assert.throws(()=>parseDebtSnapshot({...snapshot,accounts:[account(),account()]}));
});
