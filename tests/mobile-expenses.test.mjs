import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank,row,report,restore} from '../v2-d/model.mjs';
import {mobileExpenseItems,mobileExpenseChange} from '../v2-f/mobile-expense-model.mjs';
const period='2026-12',today='2026-12-12';
function fixture(){const b=blank();b.initial={USD:1000,COP:100000};b.cards=['Sample card'];b.colombiaCards=['Sample COP card'];for(const m of ['2026-11',period,'2027-01'])b.months[m]={rows:[],closed:null,fx:null,allocations:[]};return b;}
const change=(b,options={})=>mobileExpenseChange(b,{mode:'add',period,today,values:{name:'Groceries',amount:'25.10',date:today,cc:'USD',payment:'Cash'},...options});
test('Mobile adds to the same restorable ledger without changing saved months or rules',()=>{
 const b=fixture(),before=structuredClone(b),next=change(b).budget;
 assert.deepEqual(b,before);assert.equal(next.months[period].rows.length,1);assert.deepEqual(next.months['2026-11'],b.months['2026-11']);
 const r=next.months[period].rows[0];assert.equal(r.actual,null);assert.equal(r.plan,25.1);assert.equal(r.rule,null);assert.equal(r.cc,'USD');assert.equal(restore(next).months[period].rows[0].id,r.id);
});
test('Clear records actual amount/date, preserves schedule and planned amount, and separates currencies',()=>{
 const b=fixture(),r={...row(period,{name:'Utility',amount:40,day:5}),id:'utility',rule:'recurring',note:'Imported metadata',memo:'Existing note'};
 b.months[period].rows=[r];b.rules={recurring:{frequency:'Monthly',anchor:r.due,from:period,template:{...r}}};
 const result=change(b,{mode:'clear',entryId:r.id,values:{amount:'32,50',date:today,payment:'Cash'}}).budget;
 assert.equal(result.months[period].rows[0].actual,32.5);assert.equal(result.months[period].rows[0].plan,40);assert.deepEqual(result.rules,b.rules);assert.equal(result.months[period].rows[0].memo,'Existing note');
 assert.equal(report(result)[period].USD.ending,967.5);assert.equal(report(result)[period].COP.ending,100000);assert.equal(report(result)['2027-01'].USD.opening,967.5);
 const cop=change(result,{values:{name:'COP bill',amount:'15000',date:today,cc:'COP',payment:'Cash',cleared:true}}).budget;
 assert.equal(report(cop)[period].USD.ending,967.5);assert.equal(report(cop)[period].COP.ending,85000);
});
test('Card purchase does not also deduct cash and correcting its posted amount preserves metadata',()=>{
 const b=change(fixture(),{values:{name:'Card purchase',amount:'50',date:today,cc:'USD',payment:'Sample card',cleared:true,note:'Detailed note'}}).budget;
 const r=b.months[period].rows[0];assert.equal(r.cardPlan.charge,50);assert.equal(report(b)[period].USD.ending,1000);
 const next=change(b,{mode:'edit',entryId:r.id,values:{name:r.name,amount:'45',date:today,payment:'Sample card'}}).budget;
 assert.equal(next.months[period].rows[0].cardPlan.charge,45);assert.equal(next.months[period].rows[0].plan,50);assert.equal(next.months[period].rows[0].memo,'Detailed note');assert.equal(report(next)[period].USD.ending,1000);
});
test('Invalid/locked postings cannot mutate a budget; explicit zero is valid',()=>{
 const b=fixture(),before=structuredClone(b),defaults={name:'Test',amount:'1',date:today,cc:'USD',payment:'Cash',cleared:true};
 for(const values of [{amount:''},{amount:'1,000'},{amount:'-2'},{date:'2026-02-30'},{date:'2026-12-13'},{date:'2026-10-12'},{payment:'Unknown card'}])assert.throws(()=>change(b,{values:{...defaults,...values}}));
 assert.deepEqual(b,before);assert.equal(change(b,{values:{...defaults,amount:'0'}}).budget.months[period].rows[0].actual,0);
 b.months[period].closed={USD:1000,COP:100000};assert.throws(()=>change(b),/open month/);
});
test('Recent follows posted month; pending includes overdue bills; closed original posting stays protected',()=>{
 const b=fixture();b.months['2026-11'].rows=[{...row('2026-11',{name:'Overdue',amount:10,day:8}),id:'overdue'},{...row('2026-11',{name:'Posted later',amount:20,day:9}),id:'later',actual:20,actualDate:today}];
 assert.equal(mobileExpenseItems(b,period).length,2);assert.equal(mobileExpenseItems(b,period).find(e=>e.row.id==='later').cleared,true);
 b.months[period].closed={USD:980,COP:100000};assert(mobileExpenseItems(b,period).find(e=>e.row.id==='later').locked);
 assert.throws(()=>change(b,{mode:'edit',sourceMonth:'2026-11',entryId:'later',values:{name:'Posted later',amount:'19',date:today,payment:'Cash'}}),/Reopen/);
});
