import {noteLimit} from '../v2-d/entry-notes.mjs';
import {row} from '../v2-d/model.mjs?preview=monthly-funding-decision';
import {validatePostingChange} from '../v2-d/ledger.mjs?preview=remittance-forecast-choice';
export function updateExpenseCredit(previous,next){
 const card=next.cardPlan;
 if(next.kind!=='expense'||!card||card.due)return;
 const oldAmount=previous.actual??previous.plan,amount=next.actual??next.plan;
 if(amount===oldAmount&&next.actual===previous.actual)return;
 const full=card.fullExpense??(oldAmount>0&&(previous.cardPlan?.charge??card.charge)>=oldAmount);
 const appliesToPosted=next.actual!==null&&previous.actual===null?true:card.appliesToPosted;
 next.cardPlan={...card,fullExpense:full,appliesToPosted,charge:amount>0?(full?amount:Math.min(card.charge,amount)):card.charge};
}
const posted=r=>r.actual!==null&&r.actual!==undefined&&Boolean(r.actualDate);
export function mobileExpenseItems(budget,period){
 const end=period+'-31';
 return Object.entries(budget.months).flatMap(([sourceMonth,m])=>m.rows.filter(r=>r.kind==='expense'&&!r.skipped).flatMap(r=>{
  const cleared=posted(r);
  if(cleared?r.actualDate.slice(0,7)!==period:sourceMonth>period||sourceMonth!==period&&(!r.due||r.due>end))return [];
  return [{row:r,sourceMonth,cleared,locked:Boolean(m.closed||cleared&&budget.months[r.actualDate.slice(0,7)]?.closed)}];
 }));
}
const date=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
export function mobileExpenseChange(budget,{mode,period,sourceMonth=period,entryId,values,today}){
 if(!['add','edit','clear'].includes(mode))throw Error('Choose a valid expense action.');
 const source=budget.months[sourceMonth];
 if(!source||source.closed)throw Error('Choose an open month. Closed entries can be reviewed in Full budget.');
 const old=mode==='add'?null:source.rows.find(r=>r.id===entryId&&r.kind==='expense'&&!r.skipped);
 if(mode!=='add'&&!old)throw Error('This expense is no longer available. Refresh the list.');
 if(mode==='clear'&&posted(old))throw Error('This expense has already been cleared.');
 const cc=old?.cc??values.cc;
 if(!['USD','COP'].includes(cc))throw Error('Choose USD or COP.');
 const raw=String(values.amount??'').trim().replace(',', '.'),amount=Number(raw);
 if(!/^\d+(?:\.\d{1,2})?$/.test(raw)||!Number.isFinite(amount)||amount<0)throw Error('Enter an amount of zero or more, with up to two decimal places.');
 if(!date(values.date))throw Error('Enter a valid date.');
 const cleared=mode==='clear'||(old?posted(old):values.cleared===true);
 if(!cleared&&values.date.slice(0,7)!==period)throw Error('Use a date in the selected month, or choose another month.');
 const next=structuredClone(budget),m=next.months[sourceMonth];
 const edited=old?structuredClone(old):row(period,{kind:'expense',name:'',amount,day:Number(values.date.slice(-2))});
 if(mode!=='clear'){
  edited.name=String(values.name??'').trim();if(!edited.name)throw Error('Enter what the expense was for.');
  if(edited.name.length>200)throw Error('Keep the expense name under 200 characters.');
  edited.memo=String(values.note??edited.memo??'').trim();
  if(edited.memo.length>noteLimit)throw Error('Keep the note within '+noteLimit+' characters.');
 }
 if(cleared){edited.actual=amount;edited.actualDate=values.date;}
 else {edited.plan=amount;edited.due=values.date;}
 if(!old){edited.cc=cc;edited.cadenceChoice='One time';edited.autopay=false;}
 const payment=values.payment??old?.cardPlan?.name??'Cash';
 const allowed=cc==='USD'?(budget.cards??[]):[...(budget.colombiaCards??[]),...(budget.colombiaCreditLines??[])];
 const canCorrect=!old?.cardPlan?.posted&&!(old?.actual!==null&&old?.actual!==undefined&&budget.months[(old.actualDate||old.due).slice(0,7)]?.closed);
 if(!canCorrect&&payment!==(old?.cardPlan?.name??'Cash'))throw Error('This payment method is locked. Review the entry in Full budget.');
 if(canCorrect){
  if(payment==='Cash')edited.cardPlan=null;
  else {
   if(!allowed.includes(payment)&&payment!==old?.cardPlan?.name)throw Error('Choose a payment method for this currency.');
   if(payment!==old?.cardPlan?.name){
    if(!(amount>0))throw Error('Enter a positive amount to use a card.');
    edited.cardPlan=old?.cardPlan?{...old.cardPlan,name:payment,charge:Math.min(old.cardPlan.charge,amount)}:{name:payment,charge:amount,due:'',posted:'',fullExpense:true};
    if(cleared&&!edited.cardPlan.due)edited.cardPlan.appliesToPosted=true;
   }
  }
 }
 updateExpenseCredit(old??{plan:null,actual:null},edited);
 validatePostingChange(next.months,old,edited,today);
 if(old)m.rows=m.rows.map(r=>r.id===entryId?edited:r);else m.rows.push(edited);
 return {budget:next,entryId:edited.id,sourceMonth};
}
