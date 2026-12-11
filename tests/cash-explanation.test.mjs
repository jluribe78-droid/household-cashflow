import assert from "node:assert/strict";
import { test } from "node:test";
import { blank, row, report } from "../v2-d/model.mjs";
import { entryForecast } from "../v2-d/entry-forecast.mjs";
import { cashShortfalls } from "../v2-f/cash-explanation.mjs";

const month="2026-12";
const make=(name,kind,amount,day,extra={})=>({...row(month,{name,kind,amount,day}),id:name,...extra});
const budget=rows=>({...blank(),initial:{USD:100,COP:50},months:{[month]:{rows,closed:null}}});
test("Explains every worsening shortfall, fees and repayments using ledger balances",()=>{
 const s=budget([
  make("bill","expense",150,2),
  make("transfer","transfer",10,3,{received:35000,fee:2}),
  make("credit purchase","expense",20,4,{cardPlan:{name:"Fictional card",charge:20,due:month+"-05",posted:""}}),
  make("income","income",200,6),
  make("later bill","expense",150,7)
 ]);
 const period=report(s)[month].USD;
 const forecast=entryForecast(period,"USD");
 const results=cashShortfalls(period,"USD",forecast);
 assert.deepEqual(results.map(x=>[x.movement.rowId,x.movement.fee??false,x.before,x.point.value]),[
  ["bill",false,100,-50],["transfer",false,-50,-60],["transfer",true,-60,-62],
  ["credit purchase:card",false,-62,-82],["later bill",false,118,-32]
 ]);
 for(const x of results){
  assert.equal(x.point,forecast.movementBalances.get(x.movement));
  assert.equal(x.points[x.index][0],x.movement);
  assert.equal(Number((x.before+x.movement.delta).toFixed(2)),x.point.value);
 }
 assert.equal(results.some(x=>x.movement.rowId==="credit purchase"),false);
});

test("Uses posted dates, same-day ordering and separate currency carryovers",()=>{
 const s=budget([
  make("posted","expense",80,1,{actual:130,actualDate:month+"-04"}),
  make("same-day income","income",50,4),
  make("COP bill","expense",75,3,{cc:"COP"})
 ]);
 s.months['2027-01']={rows:[{...make('January bill','expense',30,2),due:'2027-01-02'}],closed:null};
 const reports=report(s);
 const usd=cashShortfalls(reports[month].USD,"USD");
 assert.equal(usd[0].movement.date,month+"-04");
 assert.equal(usd[0].movement.actual,true);
 assert.equal(usd[0].point.value,-30);
 assert.equal(cashShortfalls(reports[month].COP,"COP")[0].point.value,-25);
 const january=cashShortfalls(reports['2027-01'].USD,'USD')[0];
 assert.equal(january.opening,20);
 assert.equal(january.point.value,-10);
});

test("Unknown inputs never produce a fabricated numeric explanation",()=>{
 const s=budget([make('unknown','expense',null,1),make('bill','expense',150,2)]);
 assert.deepEqual(cashShortfalls(report(s)[month].USD,'USD'),[]);
 s.months[month].rows=[make('undated','expense',1,0),make('bill','expense',150,2)];
 const result=cashShortfalls(report(s)[month].USD,'USD')[0];
 assert.equal(result.incomplete,true);
 s.initial.USD=null;
 assert.deepEqual(cashShortfalls(report(s)[month].USD,'USD'),[]);
});
