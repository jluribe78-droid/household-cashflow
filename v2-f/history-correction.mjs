// Keep posting safeguards intact: explicitly reopen affected confirmations first.
export function correctionMonths(budget,sourceMonth,record){
 const periods=[sourceMonth,record?.actualDate?.slice(0,7),record?.arrivalActual?.slice(0,7),record?.cardPlan?.posted?.slice(0,7)].filter(Boolean).sort();
 const earliest=periods[0];
 return Object.keys(budget.months).sort().filter(key=>key>=earliest&&budget.months[key].closed);
}
export function reopenForCorrection(budget,sourceMonth,record,today){
 if(!budget.months[sourceMonth])throw Error('The entry month is no longer available.');
 const next=structuredClone(budget);
 for(const key of correctionMonths(budget,sourceMonth,record)){
  const m=next.months[key],prior=m.closed;
  const note='Reopened for an entry correction on '+today+'. Previous confirmed closing: USD '+prior.USD+'; COP '+prior.COP+'.';
  m.closingNote=[m.closingNote,note].filter(Boolean).join('\n');
  m.closed=null;
 }
 return next;
}
