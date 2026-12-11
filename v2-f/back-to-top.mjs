// A page utility, separate from section navigation and ledger state.
export function mountBackToTop(){
 const button=document.getElementById('back-to-top');
 if(!button)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let frame;
 const update=()=>{
  frame=undefined;
  const away=scrollY>Math.max(300,innerHeight*.65);
  const blocked=Boolean(document.querySelector('dialog[open]'));
  button.hidden=!away||blocked;
 };
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
 button.addEventListener('click',()=>{
  const destination=document.getElementById('view-sidebar-toggle');
  destination?.focus({preventScroll:true});
  window.scrollTo({top:0,left:scrollX,behavior:reduced.matches?'instant':'smooth'});
 });
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule);
 document.addEventListener('close',schedule,true);
 const observer=new MutationObserver(schedule);
 observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 update();
}
