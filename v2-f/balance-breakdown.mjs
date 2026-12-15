import {report} from '../v2-d/model.mjs?preview=monthly-funding-decision';
import {cashDelta} from '../v2-d/cash-movement.mjs';
export function balanceBreakdown(budget,period,currency){
 const figures=report(budget)[period]?.[currency];if(!figures)throw Error('Choose a saved month and currency.');
 const active=figures.events.filter(e=>e.mode==='actual'||e.stays);
 const movements=active.map(e=>{
  const amount=e.mode==='actual'?e.actual:e.plan;
  return {id:e.rowId,sourceMonth:e.sourceMonth,name:e.name,date:e.mode==='actual'?(e.posted||e.due):e.due,posted:e.mode==='actual',amount,delta:cashDelta(e,amount),credit:e.type==='expense'?Math.min(e.cardCharge??0,amount??0):0};
 });
 const pending=movements.filter(m=>!m.posted);
 const previous=Object.keys(budget.months).sort().filter(p=>p<period).at(-1);
 return {currency,opening:figures.opening,previous,confirmedOpening:previous?Boolean(budget.months[previous].closed):false,
  clearedChange:figures.actualChange,clearedBalance:figures.cleared,
  pendingChange:pending.some(m=>m.amount===null)?null:pending.reduce((n,m)=>n+m.delta,0),
  projected:figures.expected,confirmed:budget.months[period].closed?.[currency]??null,ending:figures.ending,
  creditFunded:movements.reduce((n,m)=>n+m.credit,0),movements};
}
