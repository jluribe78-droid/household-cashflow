export const nextMonth = key => {const [y,m]=key.split("-").map(Number);return m===12 ? (y+1)+"-01" : y+"-"+String(m+1).padStart(2,"0");};
export const empty = () => ({version:1,initial:{USD:null,COP:null},months:{},scenarios:[]});
export function calculate(state){
 const carry={...state.initial}, result={};
 for(const key of Object.keys(state.months).sort()){
  const month=state.months[key], opening={...carry};
  const totals={USD:{income:0,expense:0,transfer:0,missing:0},COP:{income:0,expense:0,transfer:0,missing:0}};
  for(const row of month.rows){
   const t=totals[row.cc];
   if(row.kind==="transfer"){
    if(row.amount===null)totals.USD.missing++;else totals.USD.transfer-=row.amount;
    if(row.received===null)totals.COP.missing++;else totals.COP.transfer+=row.received;
   }else if(row.amount===null)t.missing++;else t[row.kind]+=row.amount;
  }
  for(const cc of ["USD","COP"]){const t=totals[cc];t.net=t.income-t.expense;t.change=t.net+t.transfer;carry[cc]=opening[cc]===null||t.missing?null:opening[cc]+t.change;}
  result[key]={opening,totals,ending:{...carry}};
 }
 return result;
}
export function addMonth(state,key,previous){
 if(state.months[key])return;
 const prior=state.months[previous];
 state.months[key]={fx:prior?.fx??null,rows:(prior?.rows??[]).filter(r=>r.kind==="expense"&&r.repeat).map(r=>({...r,status:"Estimate",source:"",day:/^\d+$/.test(String(r.day))?Math.min(+r.day,new Date(+key.slice(0,4),+key.slice(5),0).getDate()):r.day}))};
}
export function netEstimate(s){return s.withhold===null||s.gross===null?null:s.gross/12*(1-s.withhold/100)-(s.benefits??0)-s.gross/12*(s.retirement??0)/100;}
export function valid(d){const n=x=>x===null||typeof x==="number"&&Number.isFinite(x);return d?.version===1&&d.initial&&n(d.initial.USD)&&n(d.initial.COP)&&d.months&&typeof d.months==="object"&&Object.entries(d.months).every(([k,m])=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k)&&m&&n(m.fx)&&Array.isArray(m.rows)&&m.rows.every(r=>r&&typeof r.name==="string"&&["income","expense","transfer"].includes(r.kind)&&["USD","COP"].includes(r.cc)&&n(r.amount)&&n(r.received)))&&Array.isArray(d.scenarios)&&d.scenarios.every(s=>s&&typeof s.name==="string"&&["gross","withhold","benefits","retirement"].every(k=>n(s[k])));}
