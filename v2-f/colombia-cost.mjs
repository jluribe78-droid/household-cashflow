import {copProjection} from '../v2-d/remittance-planner.mjs?release=1.9.4';

// A cost reference, never a second ledger expense or transfer.
export function colombiaCost(period,{closed=false,from,through,plan,provisional=false}={}){
 const expenses=period.events.filter(e=>e.type==='expense'&&(e.mode==='actual'||(!closed&&e.stays)));
 const missing=expenses.filter(e=>(e.mode==='actual'?e.actual:e.plan)===null).length;
 const total=expenses.reduce((sum,e)=>sum+((e.mode==='actual'?e.actual:e.plan)??0),0);
 const options={start:from,end:through,includeIncome:false,includeTransfers:false};
 const fundingPeriod=closed?{...period,events:period.events.filter(e=>e.mode==='actual')}:period;
 const local=copProjection(fundingPeriod,options);
 const projected=copProjection(fundingPeriod,{...options,includeIncome:true,includeTransfers:true});
 const savedAvailable=plan?.available;
 const override=plan?.amount===0&&plan.from<=from&&plan.through>=through&&
  savedAvailable!==''&&savedAvailable!=null&&Number.isFinite(Number(savedAvailable))&&Number(savedAvailable)>=0?
  copProjection(fundingPeriod,{...options,availableOverride:Number(savedAvailable)}):null;
 const receipts=fundingPeriod.events.filter(e=>e.type==='in'&&(e.mode==='actual'||e.stays));
 const received=receipts.some(e=>e.mode==='actual'&&e.actual>0);
 const planned=receipts.some(e=>e.mode==='plan'&&e.stays&&e.plan>0);
 let label='Needs funding',detail='Use the existing remittance plan to send funds or record local COP coverage.',warning=true;
 if(missing||local.target===null||local.incomplete){
  label='Funding needs review';detail='Missing balances, dates or amounts prevent a complete funding check.';
 }else if(local.target===0){
  label=received?'Funded by remittance':fundingPeriod.events.some(e=>e.type==='local-funding'&&e.mode==='plan'&&e.stays)?'Projected COP coverage':provisional?'Projected COP coverage':'Covered in Colombia';
  detail=received?'Received funds are already included in COP cash.':provisional?'Coverage depends on the previous month’s projected closing.':'Available COP covers the month’s cash needs.';warning=false;
 }else if(override?.target===0&&!override.incomplete){
  label='Covered in Colombia';detail='Based on available COP entered in the saved funding plan. This does not create income or a cash receipt.';warning=false;
 }else if(projected.target===0&&!projected.incomplete){
  label=planned?'Remittance planned':'Projected COP coverage';
  detail='Coverage depends on expected funds; confirm receipt when they arrive.';warning=false;
 }else if(planned&&receipts.filter(e=>e.mode==='plan'&&e.stays).reduce((sum,e)=>sum+(e.plan??0),0)>=local.target){
  label='Remittance planned';detail='The planned amount covers the gap, but receipt timing needs review before bills are due.';
 }else if(received||planned){
  label=planned?'Partially planned':'Partially funded';detail='Some funds are recorded, but the COP funding gap is not fully covered.';
 }
 return {total:missing?null:total,knownTotal:total,missing,count:expenses.length,label,detail,warning};
}
