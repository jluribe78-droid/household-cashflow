// Animate the existing control between slots, never a duplicate icon or panel overlay.
let iconFrame,iconCleanup,bodyMotion,interruptedBody;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const timing={duration:200,easing:'cubic-bezier(.2,0,.38,.9)'};
const moving=new Set();
export function sidebarMotion(name,active){
 if(active)moving.add(name);else moving.delete(name);
 document.documentElement.toggleAttribute('data-sidebar-motion',moving.size>0);
 dispatchEvent(new CustomEvent('sidebar-motion',{detail:{active:moving.size>0}}));
}
export function captureControl(control){
 const rect=control?.getBoundingClientRect();
 cancelAnimationFrame(iconFrame);iconFrame=undefined;iconCleanup?.();iconCleanup=undefined;
 return rect;
}
export function settleControl(control,before){
 if(!control||!before||reduced.matches)return;
 const after=control.getBoundingClientRect();
 const slot=document.createElement('span');slot.setAttribute('aria-hidden','true');
 Object.assign(slot.style,{width:after.width+'px',height:after.height+'px',flex:'none',display:'block'});
 control.before(slot);
 const saved=control.style.cssText;
 Object.assign(control.style,{position:'fixed',left:after.left+'px',top:after.top+'px',right:'auto',bottom:'auto',width:after.width+'px',height:after.height+'px',margin:'0',zIndex:'30'});
 iconCleanup=()=>{control.style.cssText=saved;slot.remove();};
 // The destination moves as the grid reflows. Follow its actual slot rather
 // than landing on a stale rectangle and snapping when fixed positioning ends.
 const start=performance.now();
 const step=now=>{
  const p=Math.min(1,(now-start)/timing.duration),ease=1-Math.pow(1-p,3);
  const target=slot.getBoundingClientRect();
  control.style.transform=`translate(${before.left+(target.left-before.left)*ease-after.left}px,${before.top+(target.top-before.top)*ease-after.top}px)`;
  if(p<1&&!reduced.matches)iconFrame=requestAnimationFrame(step);
  else {iconFrame=undefined;iconCleanup?.();iconCleanup=undefined;}
 };
 step(start);
}
export function stopPanelMotion(){
 if(bodyMotion?.playState==='running'){
  const panel=bodyMotion.effect.target;
  interruptedBody={height:panel.getBoundingClientRect().height,opacity:getComputedStyle(panel).opacity};
 }else interruptedBody=undefined;
 bodyMotion?.cancel();bodyMotion=undefined;
}
export function revealPanel(panel){
 const from=interruptedBody;interruptedBody=undefined;
 bodyMotion?.cancel();bodyMotion=undefined;
 if(reduced.matches){sidebarMotion('income',false);return;}
 sidebarMotion('income',true);
 const compact=matchMedia('(max-width: 980px)').matches,end=panel.getBoundingClientRect().height;
 bodyMotion=panel.animate(compact?[{height:(from?.height??0)+'px',opacity:from?.opacity??0,overflow:'clip'},{height:end+'px',opacity:1,overflow:'clip'}]:[{opacity:from?.opacity??0},{opacity:1}],timing);
 bodyMotion.onfinish=()=>sidebarMotion('income',false);
}
export function collapsePanel(panel,finish){
 const from=interruptedBody;interruptedBody=undefined;
 bodyMotion?.cancel();bodyMotion=undefined;
 if(reduced.matches){finish();sidebarMotion('income',false);return;}
 sidebarMotion('income',true);
 const compact=matchMedia('(max-width: 980px)').matches,height=from?.height??panel.getBoundingClientRect().height;
 bodyMotion=panel.animate(compact?[{height:height+'px',overflow:'clip',opacity:from?.opacity??1},{height:'0px',overflow:'clip',opacity:0}]:[{opacity:from?.opacity??1},{opacity:0}],timing);
 bodyMotion.onfinish=()=>{finish();sidebarMotion('income',false);};
}
reduced.addEventListener('change',()=>{if(reduced.matches){cancelAnimationFrame(iconFrame);iconFrame=undefined;iconCleanup?.();iconCleanup=undefined;bodyMotion?.finish();sidebarMotion('income',false);}});
