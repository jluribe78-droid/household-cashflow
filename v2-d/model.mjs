import { cashDelta } from "./cash-movement.mjs";
import { noteLimit } from "./entry-notes.mjs";
import { schoolPaycheck, schoolEstimatePrefix } from "./school-paycheck.mjs";
import {valid, netEstimate, nextMonth} from "../model.mjs";
export {netEstimate,nextMonth};
export const currencies=["USD","COP"];
export const backupPaycheckEstimate="Forecast amount uses the last nonzero paycheck in the backup. Review before relying on it.";
const autopayLabel=name=>/\bauto[\s-]?pay\b/i.test(name);
export const schedules=["One time","Weekly","Every two weeks","Monthly","Every three months","Annual"];
export const markerCadence=marker=>({W:"Weekly",M:"Monthly","3M":"Every three months"}[String(marker).trim().toUpperCase()]??null);
export const incomeGroups=["My salary","My wife's salary","Additional income"];
export const incomeSources=[
 {id:"paycheck",name:"Paycheck"},{id:"contract",name:"Contract / 1099"},
 {id:"sale",name:"Sale"},{id:"rent",name:"Rental income"},{id:incomeGroups[2],name:"Other income"}
];
const personInLabel=label=>typeof label==="string"?
 label.match(/^(.+?)(?:['’]s)\s+(?:(?:net\s+)?salary|paycheck|income)$/i)?.[1]??"":"";
export function incomeGroup(r){
 if(incomeGroups.includes(r.incomeGroup))return r.incomeGroup;
 if(incomeSources.some(s=>s.id===r.incomeGroup))return r.incomeGroup;
 if(typeof r.incomeGroup==="string"&&/^stream-[a-f0-9-]+$/i.test(r.incomeGroup))return r.incomeGroup;
 if(personInLabel(r.incomeGroup)||/(?:salary|paycheck)$/i.test(r.name.trim()))return "paycheck";
 return incomeGroups[2];
}
export const incomeSource=r=>incomeGroups.slice(0,2).includes(incomeGroup(r))?"paycheck":incomeGroup(r);
export function incomePerson(r){
 return typeof r.incomeOwner==="string"&&r.incomeOwner.trim()||personInLabel(r.incomeGroup)||personInLabel(r.name);
}
export const blank=()=>({version:2,initial:{USD:null,COP:null},months:{},scenarios:[],rules:{}});
export const id=()=>crypto.randomUUID();
const number=x=>x===null||Number.isFinite(x);
const dateOk=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\d$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const days=k=>new Date(Date.UTC(+k.slice(0,4),+k.slice(5),0)).getUTCDate();
const date=(k,d)=>k+"-"+String(Math.min(d,days(k))).padStart(2,"0");
export function row(key, old={}){
 const day=Number(old.day);
 const due=Number.isInteger(day)&&day>=1&&day<=31?date(key,day):"";
 return {id:id(),name:old.name||"",kind:old.kind||"expense",cc:old.cc||"USD",
  plan:old.amount??null,actual:old.status==="Cleared"?old.amount:null,
  autopay:(old.kind||"expense")==="expense"&&(old.autopay??autopayLabel(old.name||"")),
  arrival:due,due,received:old.received??null,receivedActual:null,actualDate:old.status==="Cleared"?due:"",
  arrivalActual:"",fee:null,feeActual:null,provider:"",incomeGroup:old.kind==="income"?incomeGroup({name:old.name||""}):null,incomeOwner:old.incomeOwner??"",category:"",rule:null,marker:String(old.day??""),source:old.source||"",
  note:old.kind==="transfer"&&old.received!==null?"Imported COP amount is a source-rate estimate.":""};
}
export const cardPlan = r => r.kind === "expense" ? r.cardPlan : null;
const validCardPlan = p => p == null || (typeof p.name === "string" && p.name.trim() && (p.fullExpense === undefined || typeof p.fullExpense === "boolean") && (p.appliesToPosted === undefined || typeof p.appliesToPosted === "boolean") && Number.isFinite(p.charge) && p.charge > 0 && (p.due === "" || dateOk(p.due)) && (p.posted === "" || (p.due && dateOk(p.posted))));
export const canSkipRemittance=r=>r?.kind==="transfer"&&r.actual===null&&r.receivedActual===null&&r.feeActual===null&&
 !r.actualDate&&!r.arrivalActual;
const validPostingTrm=p=>p===undefined||(p&&dateOk(p.date)&&Number.isFinite(p.rate)&&p.rate>0);
const validRow=r=>(r?.localCoverage===undefined||(r.localCoverage===true&&r.kind==="transfer"&&r.plan===0&&r.actual===null&&!(r.fee>0)&&!(r.feeActual>0)))&&r&&(r.skipped===undefined||(r.skipped===true&&canSkipRemittance(r)))&&(r.excludedFromForecast===undefined||(r.excludedFromForecast===true&&canSkipRemittance(r)))&&validPostingTrm(r.postingTrm)&&(r.memo===undefined||(typeof r.memo==="string"&&r.memo.length<=noteLimit))&&validCardPlan(r.cardPlan)&&typeof r.id==="string"&&typeof r.name==="string"&&typeof r.category==="string"&&
 ["income","expense","transfer"].includes(r.kind)&&currencies.includes(r.cc)&&
 ["plan","actual","received","receivedActual","fee","feeActual"].every(k=>number(r[k]))&&
 ["due","arrival","actualDate","arrivalActual"].every(k=>r[k]===""||dateOk(r[k]));
export function restore(data){
 if(valid(data)){
  const result={...blank(),initial:data.initial,scenarios:data.scenarios};
  for(const [key,m] of Object.entries(data.months).sort()){
   const entries=m.rows.map(old=>{const r=row(key,old);if(old.repeat&&r.kind==="expense"&&r.due){
     r.rule=id();result.rules[r.rule]={frequency:"Monthly",anchor:r.due,day:Number(old.day),template:{...r},from:key};
    }return r;});
   result.months[key]={fx:m.fx,sourceEnd:m.sourceEnd??null,rows:entries,closed:null,allocations:[]};
  }
  // Keep one rule per current recurring line. Older imported months are snapshots.
  const last=Object.keys(result.months).sort().at(-1);
  for(const [key,m] of Object.entries(result.months))if(key!==last)for(const r of m.rows){delete result.rules[r.rule];r.rule=null;}
  return result;
 }
 const validRemittancePlan=plan=>plan===undefined||(plan&&typeof plan==="object"&&
  ["available","from","through","target","previewArrival","budget"].every(key=>typeof plan[key]==="string"&&plan[key].length<=64)&&
  ["includeIncome","includeTransfers","arrivalCustomized"].every(key=>typeof plan[key]==="boolean")&&
  (plan.transferId===undefined||(typeof plan.transferId==="string"&&plan.transferId.length<=64&&
   ["full","fullUsd","amount"].every(key=>number(plan[key])&&(plan[key]===null||plan[key]>=0)))));
 const keyOk=k=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k);
 if(data?.version!==2||!data.initial||!currencies.every(c=>number(data.initial[c]))||
  !data.months||!data.rules||!Array.isArray(data.scenarios)||
  !data.scenarios.every(s=>s&&typeof s.name==="string"&&["gross","withhold","benefits","retirement"].every(k=>number(s[k])))||
  !Object.entries(data.months).every(([key,m])=>keyOk(key)&&m&&validRemittancePlan(m.remittancePlan)&&number(m.fx)&&Array.isArray(m.rows)&&m.rows.every(validRow)&&
    (m.closed===null||currencies.every(c=>Number.isFinite(m.closed[c])))&&Array.isArray(m.allocations)&&m.allocations.every(a=>a&&typeof a.name==="string"&&currencies.includes(a.cc)&&Number.isFinite(a.amount)))||
  !Object.values(data.rules).every(r=>r&&schedules.slice(1).includes(r.frequency)&&dateOk(r.anchor)&&keyOk(r.from)&&validRow(r.template)))throw Error("Invalid backup");
 if(data.incomeStreams!==undefined&&(!Array.isArray(data.incomeStreams)||!data.incomeStreams.every(s=>s&&typeof s.name==="string"&&/^stream-[a-f0-9-]+$/i.test(s.id))))throw Error("Invalid income streams");
 if(data.archivedIncomeSources!==undefined&&(!Array.isArray(data.archivedIncomeSources)||!data.archivedIncomeSources.every(s=>typeof s==="string")))throw Error("Invalid archived income sources");
 if(data.householdMembers!==undefined&&(!Array.isArray(data.householdMembers)||!data.householdMembers.every(n=>typeof n==="string"&&n.trim())))throw Error("Invalid household members");
 if(!Object.values(data.rules).every(r=>r.schoolPay===undefined||(r.schoolPay&&Number.isInteger(r.schoolPay.lagDays)&&r.schoolPay.lagDays>=0&&r.schoolPay.lagDays<=31&&typeof r.schoolPay.paidPlanningDays==="boolean")))throw Error("Invalid school pay settings");
 for(const key of ["cards","colombiaCards","colombiaCreditLines"]){
  if(data[key]!==undefined&&(!Array.isArray(data[key])||!data[key].every(name=>typeof name==="string"&&name.trim())))
   throw Error("Invalid payment method names");
 }
 const records=[...Object.values(data.months).flatMap(m=>m.rows),...Object.values(data.rules).map(rule=>rule.template)];
 const namedSources=new Map(records.filter(r=>r.kind==="income"&&r.incomeOwner?.trim()&&personInLabel(r.incomeGroup))
  .map(r=>[r.incomeGroup,r.incomeOwner.trim()]));
 for(const r of records){
  if(r.kind==="income"){
   r.incomeOwner=r.incomeOwner?.trim()||namedSources.get(r.incomeGroup)||incomePerson(r);
   r.incomeGroup=incomeGroup(r);
  }
  if(r.kind==="expense"&&typeof r.autopay!=="boolean")r.autopay=autopayLabel(r.name);
 }
 return data;
}
export function seedSpouseForecast(state){
 if(state.spouseForecastSeeded||Object.values(state.rules).some(r=>r.template.kind==="income"&&incomeGroup(r.template)===incomeGroups[1]))return false;
 const candidates=Object.entries(state.months).sort().flatMap(([month,m])=>m.rows
  .filter(r=>r.kind==="income"&&r.cc==="USD"&&r.source&&r.due&&incomeGroup(r)===incomeGroups[1])
  .map(r=>({...r,month}))).sort((a,b)=>a.due.localeCompare(b.due));
 const funded=candidates.filter(r=>(r.actual??r.plan)>0);
 if(funded.length<2)return false;
 const anchor=funded[0].due;
 const interval=14*86400000;
 if(!funded.every(r=>(Date.parse(r.due)-Date.parse(anchor))%interval===0))return false;
 const latest=funded.at(-1);
 const lastObserved=candidates.filter(r=>(Date.parse(r.due)-Date.parse(anchor))%interval===0).at(-1);
 const next=new Date(Date.parse(lastObserved.due)+interval).toISOString().slice(0,10);
 state.rules[id()]={frequency:"Every two weeks",anchor:next,day:+next.slice(8),from:next.slice(0,7),
  template:{...latest,name:latest.name,plan:latest.actual??latest.plan,actual:null,actualDate:"",due:next,
   source:"",marker:"",incomeGroup:incomeGroups[1],note:backupPaycheckEstimate}};
 state.spouseForecastSeeded=true;
 return true;
}
export function occurrences(rule,key){
 if(key<rule.from||key<rule.anchor.slice(0,7))return [];
 if(["Monthly","Every three months","Annual"].includes(rule.frequency)){
  const interval={Monthly:1,"Every three months":3,Annual:12}[rule.frequency];
  const offset=(+key.slice(0,4)-+rule.anchor.slice(0,4))*12+(+key.slice(5)-+rule.anchor.slice(5,7));
  if(offset%interval)return [];
  const due=date(key,rule.day||+rule.anchor.slice(8));
  return due>=rule.anchor?[due]:[];
 }
 const start=Date.parse(key+"-01"), end=Date.parse(nextMonth(key)+"-01"), anchor=Date.parse(rule.anchor);
 const step=(rule.frequency==="Weekly"?7:14)*86400000;
 const dates=[];
 for(let t=anchor+Math.max(0,Math.ceil((start-anchor)/step))*step;t<end;t+=step)dates.push(new Date(t).toISOString().slice(0,10));
 return dates;
}
export function usesSchoolCalendar(rule){
 return rule.frequency==="Every two weeks"&&rule.template.kind==="income"&&rule.template.cc==="USD"&&
  Boolean(rule.schoolPay)&&incomeSource(rule.template)==="paycheck";
}
function applySchoolEstimate(entry, rule){
 if(!usesSchoolCalendar(rule))return entry;
 const estimate=schoolPaycheck(entry.due,rule.template.plan,rule.schoolPay);
 return estimate?{...entry,plan:estimate.amount,note:estimate.note}:
  {...entry,plan:rule.template.plan,note:schoolEstimatePrefix+" Pay period falls outside the verified 2026–27 calendar. Review the amount."};
}
export function refreshSchoolEstimates(state){
 let changed=false;
 for(const month of Object.values(state.months)){
  if(month.closed)continue;
  month.rows=month.rows.map(entry=>{
   const rule=state.rules[entry.rule];
   if(!rule||entry.actual!==null||entry.source||
      (entry.note!==backupPaycheckEstimate&&!entry.note?.startsWith(schoolEstimatePrefix)))return entry;
   const next=usesSchoolCalendar(rule)?applySchoolEstimate(entry,rule):
    entry.note?.startsWith(schoolEstimatePrefix)?{...entry,plan:rule.template.plan,note:""}:entry;
   if(next.plan===entry.plan&&next.note===entry.note)return entry;
   changed=true;
   return next;
  });
 }
 return changed;
}
export function generated(rule,key,ruleId){
 const t=rule.template;
 const lag=t.kind==="transfer"&&t.arrival&&t.due?(Date.parse(t.arrival)-Date.parse(t.due)):0;
 return occurrences(rule,key).map(due=>applySchoolEstimate({...t,id:id(),rule:ruleId,due,
  arrival:new Date(Date.parse(due)+lag).toISOString().slice(0,10),
  memo:undefined,skipped:undefined,excludedFromForecast:undefined,postingTrm:undefined,cardPlan:null,actual:null,actualDate:"",arrivalActual:"",receivedActual:null,feeActual:null,source:"",marker:""},rule));
}
export function draftMonth(state,key){
 const prior=state.months[Object.keys(state.months).sort().at(-1)];
 return {rows:Object.entries(state.rules).flatMap(([ruleId,r])=>generated(r,key,ruleId)),
  fx:prior?.fx??null,closed:null,sourceEnd:null,allocations:(prior?.allocations??[]).map(a=>({...a}))};
}
function legs(r){
 if(r.skipped||r.excludedFromForecast&&canSkipRemittance(r))return [];
 if(r.kind!=="transfer"){
  const expense={cc:r.cc,type:r.kind,plan:r.plan,actual:r.actual,due:r.due,posted:r.actualDate};
  const card=cardPlan(r);
  if(!card)return [expense];
  const charge=Math.min(card.charge,r.actual??r.plan??0);
  if(!card.due)return [{...expense,cardCharge:r.actual===null||card.appliesToPosted?charge:0}];
  return [{...expense,cardCharge:charge},{
   cc:r.cc,type:"card-payment",plan:charge,actual:card.posted?charge:null,due:card.due,posted:card.posted
  }];
 }
 if(r.localCoverage)return [{cc:"COP",type:"local-funding",plan:r.received,actual:r.receivedActual,due:r.arrival,posted:r.arrivalActual}];
 return [
  {cc:"USD",type:"out",plan:r.plan,actual:r.actual,due:r.due,posted:r.actualDate},
  {cc:"COP",type:"in",plan:r.received,actual:r.receivedActual,due:r.arrival,posted:r.arrivalActual},
  {cc:"USD",type:"expense",plan:r.fee??0,actual:r.feeActual,due:r.due,posted:r.actualDate,fee:true}];
}
export function report(state){
 const events={};
 for(const [month,m] of Object.entries(state.months))for(const r of m.rows)for(const l of legs(r)){
  const rowId=l.type==="card-payment"?r.id+":card":r.id;
  const name=l.type==="card-payment"?r.cardPlan.name+" payment · "+r.name:r.name;
  const expected=l.due.slice(0,7)||month;
  const actualPeriod=l.actual!==null?(l.posted||l.due).slice(0,7)||month:null;
  (events[expected]??=[]).push({...l,rowId,name,sourceMonth:month,category:r.category,mode:"plan",stays:actualPeriod===null});
  if(actualPeriod)(events[actualPeriod]??=[]).push({...l,rowId,name,sourceMonth:month,category:r.category,mode:"actual"});
 }
 const results={};
 let carry={...state.initial};
 for(const key of Object.keys(state.months).sort()){
  const month=state.months[key];
  const result={};
  for(const cc of currencies){
   const opening=carry[cc], rows=(events[key]??[]).filter(l=>l.cc===cc);
   const sums={plannedIncome:0,plannedExpense:0,actualIncome:0,actualExpense:0,plannedRemittance:0,actualRemittance:0,actualChange:0,forecastChange:0,unknown:0,unscheduled:0};
   const dated=[];
   for(const l of rows){
    const isActual=l.mode==="actual", amount=isActual?l.actual:l.plan;
    if(l.type==="income")sums[isActual?"actualIncome":"plannedIncome"]+=amount??0;
    if(l.type==="expense")sums[isActual?"actualExpense":"plannedExpense"]+=amount??0;
    if(l.type==="in"||l.type==="out")sums[isActual?"actualRemittance":"plannedRemittance"]+=amount??0;
    if(!isActual&&!l.stays)continue;
    if(amount===null){sums.unknown++;continue;}
    const delta=cashDelta(l,amount);
    if(isActual)sums.actualChange+=delta;
    sums.forecastChange+=delta;
    if(!amount&&(!isActual||l.fee))continue;
    const when=isActual?(l.posted||l.due):l.due;
    if(!when){sums.unscheduled++;continue;}
    dated.push({date:when,delta,name:l.name,rowId:l.rowId,actual:isActual});
   }
   dated.sort((a,b)=>a.date.localeCompare(b.date));
   const grouped=Object.groupBy(dated,l=>l.date);
   const cashBalance=value=>value===null?null:Number(value.toFixed(2))||0;
   let balance=opening, clearedRunning=opening, low=opening, lowDate=null;
   const timeline=Object.entries(grouped).map(([date,items])=>{
    if(balance!==null){balance+=items.reduce((sum,l)=>sum+l.delta,0);if(balance<low){low=balance;lowDate=date;}}
    const movements=items.map(item=>{
     if(item.actual&&clearedRunning!==null)clearedRunning+=item.delta;
     return {...item,clearedAfter:item.actual?cashBalance(clearedRunning):null};
    });
    return {date,items:movements,balance:cashBalance(balance)};
   });
   const expected=opening===null||sums.unknown?null:cashBalance(opening+sums.forecastChange);
   const cleared=opening===null?null:cashBalance(opening+sums.actualChange);
   carry[cc]=month.closed?.[cc]??expected;
   result[cc]={...sums,opening,expected,cleared,ending:carry[cc],low:cashBalance(low),lowDate,timeline,events:rows};
  }
  results[key]=result;
 }
 return results;
}
export function applyScenario(state,key,selected,net){
 const targets=state.months[key].rows.filter(r=>selected.includes(r.id)&&r.kind==="income"&&incomeSource(r)==="paycheck"&&r.cc==="USD"&&r.actual===null);
 if(!targets.length||!Number.isFinite(net)||net<0)throw Error("Choose at least one planned USD paycheck and enter a valid estimate.");
 const cents=Math.round(net*100), per=Math.floor(cents/targets.length);
 targets.forEach((r,i)=>{
  r.plan=(i===targets.length-1?cents-per*i:per)/100;
  if(r.note===backupPaycheckEstimate||r.note?.startsWith(schoolEstimatePrefix))r.note="";
 });
}
