import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank,row,report,restore} from '../v2-d/model.mjs';
import {monthDeletionBlock,deleteMonthPlan,draftFromLatestPlan} from '../v2-f/month-plan.mjs';
const dec='2026-12',jan='2027-01';
function fixture(){const b=blank();b.initial={USD:1000,COP:200000};for(const key of [dec,jan])b.months[key]={rows:[],closed:null,allocations:[],fx:null};const bill={...row(dec,{name:'Updated recurring bill',amount:125,day:20}),id:'dec-bill',rule:'bill'};b.months[dec].rows=[bill,{...row(dec,{name:'COP bill',amount:30000,day:21,cc:'COP'}),id:'cop-bill'}];b.rules.bill={frequency:'Monthly',anchor:bill.due,from:dec,template:{...bill,name:'Old name',plan:80}};b.months[jan].rows=draftFromLatestPlan(b,jan).rows;return b;}
test('Delete/recreate retains December and separate provisional opening balances, using its updated planned expense',()=>{
 const b=fixture(),snapshot=structuredClone(b),before=report(b)[dec],deleted=deleteMonthPlan(b,jan);
 assert.deepEqual(b,snapshot);assert.deepEqual(deleted.months[dec],b.months[dec]);assert.deepEqual(deleted.rules,b.rules);assert.deepEqual(deleted.initial,b.initial);
 deleted.months[jan]=draftFromLatestPlan(deleted,jan);const after=report(deleted);
 assert.equal(after[jan].USD.opening,before.USD.ending);assert.equal(after[jan].COP.opening,before.COP.ending);
 assert.equal(deleted.months[jan].rows[0].plan,125);assert.equal(deleted.months[jan].rows[0].name,'Updated recurring bill');assert.equal(deleted.months[jan].rows[0].actual,null);assert.notEqual(deleted.months[jan].rows[0].id,'dec-bill');
 assert.deepEqual(restore(deleted).months[dec],deleted.months[dec]);
 deleted.months[dec].rows[0].plan=140;assert.equal(report(deleted)[jan].USD.opening,860);assert.equal(report(deleted)[jan].COP.opening,170000);
});
test('Confirmed December endings carry independently after January is replanned',()=>{
 const b=fixture();b.months[dec].closed={USD:720,COP:123456};const next=deleteMonthPlan(b,jan);next.months[jan]=draftFromLatestPlan(next,jan);
 assert.equal(report(next)[jan].USD.opening,720);assert.equal(report(next)[jan].COP.opening,123456);assert.deepEqual(next.months[dec],b.months[dec]);
});
test('Protects first/earlier/closed months and cleared activity including explicit zero',()=>{
 const b=fixture();assert.match(monthDeletionBlock(b,dec),/latest/);const one=deleteMonthPlan(b,jan);assert.match(monthDeletionBlock(one,dec),/first/);
 for(const patch of [{actual:0},{actualDate:'2027-01-02'},{feeActual:0},{receivedActual:0},{cardPlan:{posted:'2027-01-02'}}]){
  const copy=structuredClone(b);Object.assign(copy.months[jan].rows[0],patch);assert.throws(()=>deleteMonthPlan(copy,jan),/cleared/);assert(copy.months[jan]);
 }
 b.months[jan].closed={USD:0,COP:0};assert.throws(()=>deleteMonthPlan(b,jan),/Reopen/);
});
test('Cross-month postings, card repayments and remittance arrivals cannot lose their reporting month',()=>{
 for(const patch of [{actual:5,actualDate:'2027-01-02'},{cardPlan:{due:'2027-01-10'}},{kind:'transfer',arrival:'2027-01-03'}]){
  const b=fixture();Object.assign(b.months[dec].rows[0],patch);assert.throws(()=>deleteMonthPlan(b,jan),/linked/);
 }
});
test('Open months continue live across several months without closing or recreating them',()=>{
 const b=fixture();b.months['2027-02']={rows:[],closed:null,allocations:[],fx:null};
 const janId=b.months[jan].rows[0].id;
 let reports=report(b);assert.equal(reports[jan].USD.opening,875);assert.equal(reports['2027-02'].USD.opening,750);
 b.months[dec].rows[0].actual=150;b.months[dec].rows[0].actualDate='2026-12-20';
 b.months[dec].rows[1].plan=40000;
 reports=report(b);assert.equal(reports[jan].USD.opening,850);assert.equal(reports[jan].COP.opening,160000);assert.equal(reports['2027-02'].USD.opening,725);assert.equal(reports['2027-02'].COP.opening,160000);
 assert.equal(b.months[jan].rows[0].id,janId);assert.equal(b.months[jan].rows[0].plan,125);
 for(const m of Object.values(b.months))assert.equal(m.closed,null);
});
test('Replanning does not resurrect stale frequent schedules or collapse distinct active rules',()=>{
 const b=fixture(),before=structuredClone(b);
 for(const [id,frequency]of [['stale-monthly','Monthly'],['stale-weekly','Weekly'],['annual','Annual']])b.rules[id]={...b.rules.bill,frequency,anchor:'2026-01-05',template:{...b.rules.bill.template,id:id+'-template',rule:id},from:'2026-01'};
 b.rules['second-active']={...b.rules.bill,template:{...b.rules.bill.template,id:'other-template',rule:'second-active'}};
 b.months[dec].rows.push({...b.months[dec].rows[0],id:'other-active',rule:'second-active',plan:60});
 const source=structuredClone(b),next=deleteMonthPlan(b,jan),draft=draftFromLatestPlan(next,jan);
 assert(!draft.rows.some(r=>r.rule.startsWith('stale')));assert(draft.rows.some(r=>r.rule==='annual'));
 assert.equal(draft.rows.filter(r=>r.rule==='bill').length,1);assert.equal(draft.rows.filter(r=>r.rule==='second-active').length,1);
 assert.deepEqual(b,source);assert.deepEqual(next.months[dec],b.months[dec]);assert.deepEqual(next.rules,b.rules);
});
test('Weekly imported occurrence rules produce one series; same-date distinct bills remain distinct',()=>{
 const b=fixture();b.months[dec].rows=[];b.rules={};
 for(const [id,day,amount]of [['w1',5,10],['w2',12,12],['w3',19,15]]){
  const r={...row(dec,{name:'Weekly supplies',amount,day}),id,rule:id};b.months[dec].rows.push(r);b.rules[id]={frequency:'Weekly',anchor:r.due,from:dec,template:{...r}};
 }
 const before=structuredClone(b),draft=draftFromLatestPlan(b,jan);assert.equal(draft.rows.length,5);assert(draft.rows.every(r=>r.plan===15));assert.deepEqual(b,before);
 const duplicate={...b.months[dec].rows.at(-1),id:'separate',rule:'separate'};b.months[dec].rows.push(duplicate);b.rules.separate={...b.rules.w3,template:{...duplicate}};
 assert.equal(draftFromLatestPlan(b,jan).rows.length,20);
});
