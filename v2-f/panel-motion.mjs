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
 Object.assign(control.style,{position:'fixed',left:before.left+'px',top:before.top+'px',right:'auto',bottom:'auto',width:after.width+'px',height:after.height+'px',margin:'0',zIndex:'30',transform:'none'});
 iconCleanup=()=>{control.style.cssText=saved;slot.remove();};
 // The destination moves as the grid reflows. Follow its actual slot rather
 // than landing on a stale rectangle and snapping when fixed positioning ends.
 const start=performance.now();
 const layout=control.closest('.entries-layout'),panel=document.getElementById('household-income-panel');
 const step=now=>{
  const p=Math.max(0,Math.min(1,(now-start)/timing.duration)),ease=1-Math.pow(1-p,3);
  const target=slot.getBoundingClientRect();
  let x=target.left;
  if(layout&&matchMedia('(min-width: 981px)').matches){
   if(control.closest('.income-panel-heading'))x=layout.getBoundingClientRect().right-parseFloat(getComputedStyle(panel).paddingRight)-after.width;
   else x+=layout.getBoundingClientRect().right-layout.querySelector('.expenses-panel').getBoundingClientRect().right;
  }
  control.style.left=before.left+(x-before.left)*ease+'px';
  control.style.top=before.top+(target.top-before.top)*ease+'px';
  if(p<1&&!reduced.matches)iconFrame=requestAnimationFrame(step);
  else {iconFrame=undefined;iconCleanup?.();iconCleanup=undefined;}
 };
 step(start);
}
export function stopPanelMotion(){
 if(bodyMotion?.playState==='running'){
  const panel=bodyMotion.effect.target;
  const style=getComputedStyle(panel);
  interruptedBody={height:panel.getBoundingClientRect().height,opacity:style.opacity,paddingTop:style.paddingTop,paddingBottom:style.paddingBottom};
 }else interruptedBody=undefined;
 bodyMotion?.cancel();bodyMotion=undefined;
}
export function revealPanel(panel){
 const from=interruptedBody;interruptedBody=undefined;
 bodyMotion?.cancel();bodyMotion=undefined;
 if(reduced.matches){sidebarMotion('income',false);return;}
 sidebarMotion('income',true);
 const compact=matchMedia('(max-width: 980px)').matches,end=panel.getBoundingClientRect().height,style=getComputedStyle(panel);
 const padding={paddingTop:style.paddingTop,paddingBottom:style.paddingBottom};
 bodyMotion=panel.animate(compact?[{height:(from?.height??0)+'px',paddingTop:from?.paddingTop??'0px',paddingBottom:from?.paddingBottom??'0px',minHeight:'0px',opacity:from?.opacity??0,overflow:'clip'},{height:end+'px',...padding,minHeight:'0px',opacity:1,overflow:'clip'}]:[{opacity:from?.opacity??0},{opacity:1}],timing);
 bodyMotion.onfinish=()=>sidebarMotion('income',false);
}
export function collapsePanel(panel,finish){
 const from=interruptedBody;interruptedBody=undefined;
 bodyMotion?.cancel();bodyMotion=undefined;
 if(reduced.matches){finish();sidebarMotion('income',false);return;}
 sidebarMotion('income',true);
 const compact=matchMedia('(max-width: 980px)').matches,height=from?.height??panel.getBoundingClientRect().height,style=getComputedStyle(panel);
 bodyMotion=panel.animate(compact?[{height:height+'px',paddingTop:from?.paddingTop??style.paddingTop,paddingBottom:from?.paddingBottom??style.paddingBottom,minHeight:'0px',overflow:'clip',opacity:from?.opacity??1},{height:'0px',paddingTop:'0px',paddingBottom:'0px',minHeight:'0px',overflow:'clip',opacity:0}]:[{opacity:from?.opacity??1},{opacity:0}],timing);
 bodyMotion.onfinish=()=>{finish();sidebarMotion('income',false);};
}
reduced.addEventListener('change',()=>{if(reduced.matches){cancelAnimationFrame(iconFrame);iconFrame=undefined;iconCleanup?.();iconCleanup=undefined;bodyMotion?.finish();sidebarMotion('income',false);}});
