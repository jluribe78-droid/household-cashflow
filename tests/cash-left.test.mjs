import assert from "node:assert/strict";
import { test } from "node:test";
import { report, blank, row } from "../v2-d/model.mjs";
import { entryForecast } from "../v2-d/entry-forecast.mjs";
import { copCoverageWithoutNewFunds } from "../v2-d/remittance-planner.mjs";

const month="2026-12", next="2027-01";
const day=n=>month+"-"+String(n).padStart(2,"0");
const make=(name,kind,amount,n,extra={})=>({...row(month,{name,kind,amount,day:n}),id:name,...extra});
test("Cash Left follows cash, credit, fees, and arrivals in date order", () => {
  const state=blank();
  state.initial={USD:1000,COP:100000};
  const posted=make("posted","expense",210,1,{actual:200,actualDate:day(2)});
  const income=make("income","income",300,5);
  const bill=make("bill","expense",900,5);
  const transfer=make("transfer","transfer",100,7,{fee:5,received:400000,arrival:next+"-02"});
  const card=make("card","expense",50,8,{cardPlan:{name:"Card",charge:50,due:day(10),posted:""}});
  state.months[month]={rows:[income,bill,posted,transfer,card],closed:null};
  state.months[next]={rows:[],closed:null};
  let reports=report(state);
  const forecast=(m,c)=>entryForecast(reports[m][c],c);
  let balances=forecast(month,"USD").balances;
  assert.equal(balances.get("posted").value,800);
  assert.equal(balances.get("bill").value,-100);
  assert.equal(balances.get("bill").amountNeeded,100);
  assert.equal(balances.get("income").value,200);
  assert.equal(balances.get("transfer").value,95);
  const december=forecast(month,"USD");
  const [principal,fee]=december.entries.get("transfer");
  assert.equal(december.movementBalances.get(principal).value,100);
  assert.equal(december.movementBalances.get(fee).value,95);
  assert.equal(balances.get("card").value,95);
  assert.equal(balances.get("card:card").value,45);
  assert.equal(reports[next].USD.opening,45);
  for(const key of [month,next])for(const cc of ["USD","COP"]){
    const period=reports[key][cc];
    const points=[...forecast(key,cc).movementBalances.values()];
    if(points.length)assert.equal(points.at(-1).value,period.ending);
    if(key===next)assert.equal(period.opening,reports[month][cc].ending);
  }
  assert.equal(reports[month].COP.ending,100000);
  assert.equal(forecast(next,"COP").balances.get("transfer").value,500000);
  assert.equal(reports[month].USD.plannedExpense,1165);
});

test("Cash Left handles exact zero and an unknown amount or opening balance", () => {
  const state=blank();
  state.initial={USD:.3,COP:0};
  state.months[month]={rows:[],closed:null};
  state.months[next]={rows:[],closed:null};

  state.months[month].rows=[make("a","expense",.1,2),make("b","expense",.2,3)];
  let reports=report(state);
  const forecast=()=>entryForecast(reports[month].USD,"USD");
  assert.equal(forecast().balances.get("b").value,0);
  assert.equal(forecast().balances.get("b").amountNeeded,0);
  assert.equal(reports[next].USD.opening,0);
  state.months[month].rows[0].plan=null;
  reports=report(state);
  assert.equal(forecast().balances.get("b").value,null);
  assert.equal(reports[next].USD.opening,null);
  state.initial.USD=null;
  reports=report(state);
  assert.equal(forecast().balances.get("a").value,null);
});

test("Remittance coverage uses available COP without treating pending deposits as cash", () => {
  const state = blank();
  state.initial = { USD: 1000, COP: 100000 };
  const bill = make("Colombia bill", "expense", 90000, 8, { cc: "COP" });
  const transfer = make("Remittance", "transfer", 30, 4, { received: 120000 });
  const pendingIncome = make("Expected income", "income", 100000, 5, { cc: "COP" });
  state.months[month] = { rows: [bill, transfer, pendingIncome], closed: null };
  const available = () => copCoverageWithoutNewFunds(report(state)[month].COP, day(9), day(31));
  assert.equal(available(), true);
  assert.equal(report(state)[month].USD.ending, 970);
  bill.plan = 110000;
  assert.equal(available(), false);
  bill.plan = null;
  assert.equal(available(), false);
});


test("Confirmed local funds are available before same-day bills without changing either currency total",()=>{
 const state=blank();state.initial={USD:1000,COP:0};
 const bill=make("COP bill","expense",100000,1,{cc:"COP",actual:100000,actualDate:day(1)});
 const local=make("Local funds","transfer",0,1,{localCoverage:true,received:100000,receivedActual:100000,arrivalActual:day(1)});
 state.months[month]={rows:[bill,local],closed:null};state.months[next]={rows:[],closed:null};
 const before=structuredClone(state),period=report(state)[month];
 const forecast=entryForecast(period.COP,"COP");assert.equal(forecast.balances.get("COP bill").value,0);assert.equal([...forecast.movementBalances.values()].some(p=>p.value<0),false);
 assert.equal(period.USD.ending,1000);assert.equal(period.COP.ending,0);assert.equal(report(state)[next].COP.opening,0);assert.deepEqual(state,before);
 local.receivedActual=null;local.arrivalActual="";const pending=entryForecast(report(state)[month].COP,"COP");assert.equal(pending.balances.get("COP bill").value,-100000);
});
