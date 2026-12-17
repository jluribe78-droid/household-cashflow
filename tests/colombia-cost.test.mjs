import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank,row,report,restore} from '../v2-d/model.mjs';
import {colombiaCost} from '../v2-f/colombia-cost.mjs';
const month='2026-12',from=month+'-01',through=month+'-31';
function budget(opening=0){const b=blank();b.initial={USD:1000,COP:opening};b.months[month]={closed:null,rows:[row(month,{kind:'expense',name:'Sample COP bill',cc:'COP',amount:100000,day:20})]};return b;}
const cost=(b,options={})=>colombiaCost(report(b)[month].COP,{from,through,...options});
test('A COP cost reference never creates a USD expense, income, transfer or changes either balance',()=>{
 const b=budget(),before=structuredClone(b),figures=report(b);const x=cost(b);
 assert.equal(x.total,100000);assert.equal(x.label,'Needs funding');assert.deepEqual(b,before);assert.deepEqual(report(b),figures);
 assert.equal(figures[month].USD.expected,1000);assert.equal(figures[month].COP.expected,-100000);
 b.initial.COP=100000;assert.equal(cost(b).label,'Covered in Colombia');assert.equal(report(b)[month].USD.expected,1000);
});
test('A remittance and its fee affect USD cash once, while the COP cost remains a reference',()=>{
 const b=budget();b.months[month].rows.push({...row(month,{kind:'transfer',name:'Sample remittance',amount:30,day:15,received:100000}),fee:2});
 assert.equal(cost(b).label,'Remittance planned');assert.equal(cost(b).total,100000);
 let p=report(b)[month];assert.equal(p.USD.expected,968);assert.equal(p.USD.plannedExpense,2);assert.equal(p.COP.expected,0);
 const t=b.months[month].rows[1];Object.assign(t,{actual:30,actualDate:'2026-12-15',feeActual:2,receivedActual:100000,arrivalActual:'2026-12-16'});
 assert.equal(cost(b).label,'Funded by remittance');p=report(b)[month];assert.equal(p.USD.expected,968);assert.equal(p.USD.actualExpense,2);assert.equal(p.COP.expected,0);
});
test('Local coverage in a saved plan is explicit, scoped to its dates, and does not invent COP income',()=>{
 const b=budget(),plan={from,through,amount:0,available:'100000'};
 assert.equal(cost(b,{plan}).label,'Covered in Colombia');assert.match(cost(b,{plan}).detail,/does not create income/);
 assert.equal(report(b)[month].COP.actualIncome,0);assert.equal(report(b)[month].COP.expected,-100000);
 assert.equal(cost(b,{plan:{...plan,through:month+'-15'}}).label,'Needs funding');
 assert.equal(cost(b,{plan:{...plan,available:'0'}}).label,'Needs funding');
});
test('Partial and expected funding never claim confirmed local coverage',()=>{
 const b=budget();b.months[month].rows.push(row(month,{kind:'transfer',name:'Partial transfer',amount:10,received:40000,day:15}));
 assert.equal(cost(b).label,'Partially planned');
 b.initial.COP=100000;b.months[month].rows=[];b.months[month].rows.push(row(month,{kind:'expense',name:'Bill',cc:'COP',amount:100000,day:20}));
 assert.equal(cost(b,{provisional:true}).label,'Projected COP coverage');
 b.initial.COP=0;b.months[month].rows.push(row(month,{kind:'income',name:'Manually planned COP income',cc:'COP',amount:100000,day:10}));
 assert.equal(cost(b).label,'Projected COP coverage');
});
test('Unknown, zero, credit-funded and cleared amounts preserve the underlying expense meaning',()=>{
 const b=budget();const bill=b.months[month].rows[0];bill.plan=0;assert.equal(cost(b).total,0);assert.equal(cost(b).count,1);
 bill.plan=null;assert.equal(cost(b).total,null);assert.equal(cost(b).label,'Funding needs review');
 bill.plan=100000;Object.assign(bill,{actual:90000,actualDate:month+'-20',cardPlan:{name:'Sample card',charge:90000,due:'',posted:'',fullExpense:true,appliesToPosted:true}});
 assert.equal(cost(b).total,90000);assert.equal(report(b)[month].COP.expected,0);assert.equal(report(b)[month].USD.expected,1000);
 b.months[month].rows.push(row(month,{name:'Pending COP bill',cc:'COP',amount:10000,day:25}));
 assert.equal(cost(b).total,100000);assert.equal(cost(b,{closed:true}).total,90000);
});

test('Full funding with a same-day or late receipt is planned, with a timing warning rather than a false partial amount',()=>{
 const b=budget();b.months[month].rows.push(row(month,{kind:'transfer',name:'Same-day transfer',amount:30,received:100000,day:20}));
 assert.equal(cost(b).label,'Remittance planned');assert.equal(cost(b).warning,true);assert.match(cost(b).detail,/timing/);
 b.months[month].rows[1].arrival=month+'-25';assert.equal(cost(b).label,'Remittance planned');assert.equal(cost(b).warning,true);
});

// New funding-choice metadata remains compatible with version-2 backups.
test('Editable local/transfer funding choices survive backup restore without changing currency cash',()=>{
 const b=budget();Object.assign(b.months[month],{fx:null,allocations:[]});b.months[month].remittancePlan={fundingMode:'local',available:'100000',from,through,target:'',previewArrival:from,budget:'',includeIncome:false,includeTransfers:false,arrivalCustomized:false,transferId:'local-plan',full:100000,fullUsd:30,amount:0};
 const restored=restore(b);assert.equal(restored.months[month].remittancePlan.fundingMode,'local');
 assert.equal(cost(restored,{plan:restored.months[month].remittancePlan}).label,'Covered in Colombia');
 assert.deepEqual(report(restored),report(b));
 const p=report(restored);assert.equal(p[month].USD.expected,1000);assert.equal(p[month].COP.actualIncome,0);
 restored.months[month].remittancePlan.fundingMode='transfer';assert.equal(restore(restored).months[month].remittancePlan.fundingMode,'transfer');
});

test('Confirmed local funds replace a remittance without USD debit or invented income; both currencies carry independently',()=>{
 const b=budget();Object.assign(b.months[month],{fx:null,allocations:[]});b.months['2027-01']={closed:null,fx:null,allocations:[],rows:[row('2027-01',{name:'Next COP bill',cc:'COP',amount:50000,day:10})]};
 const funding={...row(month,{kind:'transfer',name:'Covered in Colombia',amount:0,received:100000,day:1}),localCoverage:true,receivedActual:100000,arrivalActual:from};b.months[month].rows.push(funding);
 const p=report(b);assert.equal(p[month].USD.ending,1000);assert.equal(p[month].COP.ending,0);assert.equal(p[month].COP.actualIncome,0);assert.equal(p[month].COP.actualRemittance,0);assert.equal(p['2027-01'].USD.opening,1000);assert.equal(p['2027-01'].COP.opening,0);assert.equal(p['2027-01'].COP.ending,-50000);assert.equal(cost(b).label,'Covered in Colombia');assert.deepEqual(report(restore(b)),p);
 funding.receivedActual=null;funding.arrivalActual='';assert.equal(report(b)[month].COP.cleared,0);assert.equal(report(b)[month].COP.ending,0);assert.equal(cost(b).label,'Projected COP coverage');
 delete funding.localCoverage;Object.assign(funding,{plan:30,actual:30,actualDate:from,receivedActual:100000,arrivalActual:from,feeActual:2});const q=report(b);assert.equal(q[month].USD.ending,968);assert.equal(q[month].COP.ending,0);assert.equal(cost(b).label,'Funded by remittance');
});
