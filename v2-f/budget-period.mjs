// Measure the shared period bar once per size change; ledger arithmetic is unaffected.
export function mountBudgetPeriod(){
 const bar=document.getElementById('budget-period-bar');if(!bar)return;
 let height=-1;
 const update=()=>{
  const next=bar.hidden?0:Math.ceil(bar.getBoundingClientRect().height);
  if(next===height)return;height=next;
  document.documentElement.style.setProperty('--budget-period-height',next+'px');
  dispatchEvent(new Event('resize'));
 };
 new ResizeObserver(update).observe(bar);update();
}
