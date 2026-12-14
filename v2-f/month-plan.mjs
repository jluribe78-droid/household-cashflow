import {draftMonth} from '../v2-d/model.mjs?preview=monthly-funding-decision';

export function monthDeletionBlock(budget,period){
 const keys=Object.keys(budget.months).sort(),m=budget.months[period];
 if(!m)return 'This month no longer exists.';
 if(keys.length<2)return 'Keep the first month so your opening balances stay intact.';
 if(period!==keys.at(-1))return 'Only the latest saved month can be deleted. Earlier months support later opening balances.';
 if(m.closed)return 'Reopen this month before deleting its plan.';
 const present=v=>v!==null&&v!==undefined;
 if(m.rows.some(r=>['actual','receivedActual','feeActual'].some(k=>present(r[k]))||r.actualDate||r.arrivalActual||r.cardPlan?.posted))return 'This month contains cleared activity. Its plan cannot be deleted without removing recorded history.';
 for(const [source,data]of Object.entries(budget.months)){
  if(source===period)continue;
  if(data.rows.some(r=>[r.actualDate,r.arrivalActual,r.cardPlan?.posted,r.cardPlan?.due,r.kind==='transfer'?r.arrival:null].some(d=>d?.startsWith(period))))return 'This month has a posting, card payment or transfer arrival linked to another month. Keep it to preserve that movement.';
 }
 return '';
}
export function deleteMonthPlan(budget,period){
 const blocked=monthDeletionBlock(budget,period);if(blocked)throw Error(blocked);
 const next=structuredClone(budget);delete next.months[period];return next;
}
// Replanning changes the new draft only; prior rows and recurring rules are untouched.
export function draftFromLatestPlan(budget,period){
 const draft=draftMonth(budget,period),previous=Object.keys(budget.months).filter(key=>key<period).sort().at(-1);
 const latest=new Map();
 for(const r of [...(budget.months[previous]?.rows??[])].sort((a,b)=>(a.due||'').localeCompare(b.due||''))){
  if(r.kind==='expense'&&r.rule&&!r.skipped)latest.set(r.rule,r);
 }
 // Imported weekly occurrences can each own a rule. Consolidate their draft
 // only when the current plan has one occurrence per date on the same cadence.
 const weekly=new Map();
 for(const [ruleId,r]of latest){
  const rule=budget.rules[ruleId];
  if(!['Weekly','Every two weeks'].includes(rule?.frequency)||!r.due)continue;
  const step=rule.frequency==='Weekly'?7:14;
  const phase=Math.round(Date.parse(r.due)/86400000)%step;
  const signature=JSON.stringify([r.name.trim().toLocaleLowerCase(),r.cc,r.category??'',r.provider??'',rule.frequency,phase]);
  const group=weekly.get(signature)??[];group.push({ruleId,row:r});weekly.set(signature,group);
 }
 const redundant=new Set();
 for(const group of weekly.values()){
  if(group.length<2||new Set(group.map(x=>x.row.due)).size!==group.length)continue;
  group.sort((a,b)=>a.row.due.localeCompare(b.row.due));
  for(const item of group.slice(0,-1))redundant.add(item.ruleId);
 }
 draft.rows=draft.rows.filter(r=>!redundant.has(r.rule));
 // Old orphan schedules must not resurrect bills removed from the current plan.
 // Long-cycle schedules may legitimately have no occurrence in the prior month.
 draft.rows=draft.rows.filter(r=>r.kind!=='expense'||!['Weekly','Every two weeks','Monthly'].includes(budget.rules[r.rule]?.frequency)||latest.has(r.rule));
 for(const r of draft.rows){
  const prior=latest.get(r.rule);
  if(prior&&prior.cc===r.cc){r.plan=prior.plan;r.name=prior.name;r.category=prior.category;r.autopay=prior.autopay;}
 }
 return draft;
}
