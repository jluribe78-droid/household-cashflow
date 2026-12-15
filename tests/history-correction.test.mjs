import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank,row,report,restore} from '../v2-d/model.mjs';
import {validatePostingChange} from '../v2-d/ledger.mjs';
import {correctionMonths,reopenForCorrection} from '../v2-f/history-correction.mjs';
import {balanceBreakdown} from '../v2-f/balance-breakdown.mjs';
function fixture(){const b=blank();b.initial={USD:1000,COP:100000};for(const key of ['2026-11','2026-12','2027-01'])b.months[key]={rows:[],closed:{USD:1000,COP:100000},fx:null,allocations:[]};b.months['2026-12'].rows=[{...row('2026-12',{name:'Sample expense',amount:100,day:3}),actual:100,actualDate:'2026-12-03'}];return b;}
test('Correction explicitly reopens source and later confirmations, retaining earlier months and closing notes',()=>{
 const b=fixture(),before=structuredClone(b),r=b.months['2026-12'].rows[0];b.months['2026-12'].closingNote='Original reconciliation';
 assert.deepEqual(correctionMonths(b,'2026-12',r),['2026-12','2027-01']);
 const next=reopenForCorrection(b,'2026-12',r,'2026-12-15');assert.deepEqual(next.months['2026-11'],before.months['2026-11']);
 assert.equal(next.months['2026-12'].closed,null);assert.equal(next.months['2027-01'].closed,null);assert.match(next.months['2026-12'].closingNote,/Original reconciliation/);assert.match(next.months['2026-12'].closingNote,/USD 1000; COP 100000/);
 assert.deepEqual(next.months['2026-12'].rows,b.months['2026-12'].rows);assert.deepEqual(restore(next).months,next.months);
 assert.deepEqual(b.months['2026-12'].closed,{USD:1000,COP:100000});
});
test('Editing/deleting a cleared expense and clearing income works after explicit correction, with independent carryovers',()=>{
 const b=fixture(),r=b.months['2026-12'].rows[0],edited={...r,actual:120};assert.throws(()=>validatePostingChange(b.months,r,edited,'2026-12-15'),/Reopen/);
 const next=reopenForCorrection(b,'2026-12',r,'2026-12-15');validatePostingChange(next.months,r,edited,'2026-12-15');next.months['2026-12'].rows=[edited];
 assert.equal(report(next)['2027-01'].USD.opening,880);assert.equal(report(next)['2027-01'].COP.opening,100000);
 validatePostingChange(next.months,edited,null,'2026-12-15');next.months['2026-12'].rows=[];assert.equal(report(next)['2027-01'].USD.opening,1000);
 const income=row('2026-12',{name:'Sample income',kind:'income',amount:300,day:4}),paid={...income,actual:300,actualDate:'2026-12-15'};validatePostingChange(next.months,income,paid,'2026-12-15');next.months['2026-12'].rows.push(paid);assert.equal(report(next)['2027-01'].USD.opening,1300);
 assert.throws(()=>validatePostingChange(next.months,income,{...paid,actualDate:'2026-12-16'},'2026-12-15'),/already occurred/);
});
test('A cross-month posting reopens the original posted month before recalculating later openings',()=>{
 const b=fixture(),r={...b.months['2026-12'].rows[0],actualDate:'2026-11-30'};assert.deepEqual(correctionMonths(b,'2026-12',r),['2026-11','2026-12','2027-01']);
});
test('Balance explanation separates starting cash, cleared cash, pending cash, credit and confirmed values',()=>{
 const b=blank();b.initial={USD:1000,COP:200000};const period='2026-12';b.months[period]={closed:null,fx:null,allocations:[],rows:[{...row(period,{name:'Cash expense',amount:20000,day:3,cc:'COP'}),actual:25000,actualDate:'2026-12-03'},row(period,{name:'Pending bill',amount:10000,day:20,cc:'COP'}),{...row(period,{name:'Credit expense',amount:15000,day:8,cc:'COP'}),cardPlan:{name:'Sample card',charge:15000,due:'',posted:'',fullExpense:true}},row(period,{name:'Zero item',amount:0,day:9,cc:'COP'})]};
 const x=balanceBreakdown(b,period,'COP');assert.equal(x.opening,200000);assert.equal(x.clearedChange,-25000);assert.equal(x.clearedBalance,175000);assert.equal(x.pendingChange,-10000);assert.equal(x.projected,165000);assert.equal(x.creditFunded,15000);assert.equal(x.movements.length,4);assert.equal(x.confirmed,null);
 b.months[period].closed={USD:1000,COP:170000};assert.equal(balanceBreakdown(b,period,'COP').ending,170000);b.months[period].rows[1].plan=null;assert.equal(balanceBreakdown(b,period,'COP').projected,null);assert.equal(balanceBreakdown(b,period,'COP').pendingChange,null);
});
