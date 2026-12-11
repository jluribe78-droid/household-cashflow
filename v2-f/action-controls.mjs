import { positionTooltip } from "./tooltip-placement.mjs";
const esc=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;", "'":"&#39;",'"':"&quot;"}[c]));
const paths={'use-card':'<rect x="2" y="4" width="18" height="14" rx="2"/><path d="M2 9h18m-4 7h6m-3-3v6M6 14h3"/>',payment:'<path d="M20 9V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M3 8h15m-2 6 3-3 2 2-6 6-3 1 1-3Z"/>',card:'<rect x="3" y="4" width="18" height="15" rx="2"/><path d="M3 9h18m-9 5h6m-2-2 2 2-2 2"/>',note:'<path d="M14 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-9M8 8h4m-4 4h3m-3 4h6m2-13v6m-3-3h6"/>'};
export function contextualIcon(action,label,name,kind){
 return '<button type="button" class="tertiary ledger-quiet contextual-icon'+(kind==='use-card'?' contextual-icon-emphasis':'')+'" data-action="'+esc(action)+'" data-action-tip="'+esc(label)+'" aria-label="'+esc(label+' for '+name)+'"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[kind]+'</svg><span class="contextual-icon-label">'+esc(label)+'</span></button>';
}
let dismiss=()=>{};
export const dismissActionTooltip=()=>dismiss();
export function mountActionTooltips(){
 const tooltip=document.createElement('div');tooltip.id='action-tooltip';tooltip.className='action-tooltip';tooltip.role='tooltip';tooltip.popover='manual';document.body.append(tooltip);
 let anchor,timer,blocked;
 const hide=()=>{clearTimeout(timer);anchor?.removeAttribute('aria-describedby');anchor=null;if(tooltip.matches(':popover-open'))tooltip.hidePopover();};
 dismiss=hide;
 const show=button=>{if(!button.isConnected||blocked===button)return;hide();anchor=button;tooltip.textContent=button.dataset.actionTip;button.setAttribute('aria-describedby',tooltip.id);tooltip.showPopover();positionTooltip(tooltip,button);};
 document.addEventListener('pointerover',event=>{const button=event.target.closest('[data-action-tip]');if(event.pointerType==='touch'||!button||button.contains(event.relatedTarget))return;clearTimeout(timer);timer=setTimeout(()=>show(button),250);});
 document.addEventListener('pointerout',event=>{const button=event.target.closest('[data-action-tip]');if(button&&!button.contains(event.relatedTarget)){if(blocked===button)blocked=null;clearTimeout(timer);timer=setTimeout(()=>{if(document.activeElement!==anchor)hide();},150);}});
 tooltip.addEventListener('pointerenter',()=>clearTimeout(timer));tooltip.addEventListener('pointerleave',()=>{if(document.activeElement!==anchor)hide();});
 document.addEventListener('focusin',event=>{blocked=null;if(event.target.matches('[data-action-tip]'))show(event.target);else hide();});
 document.addEventListener('focusout',event=>{if(event.target===anchor)hide();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&anchor){blocked=anchor;hide();}});
 document.addEventListener('click',hide);window.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);
}
