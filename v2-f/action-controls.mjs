import {actionExplanation} from "./illustrated-help.mjs?release=1.6.0";
import {icon} from "./icons.mjs?release=1.6.0";
import { positionTooltip } from "./tooltip-placement.mjs?release=1.6.0";
const esc=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;", "'":"&#39;",'"':"&quot;"}[c]));
export function contextualIcon(action,label,name,kind,attribute="data-action"){
 if(!["data-action","data-debt-action"].includes(attribute))throw Error("Unsupported action attribute");
 return '<button type="button" class="tertiary ledger-quiet contextual-icon'+(kind==='use-card'?' contextual-icon-emphasis':'')+'" '+attribute+'="'+esc(action)+'" data-action-tip="'+esc(label)+'" aria-label="'+esc(label+' for '+name)+'">'+icon(kind)+'<span class="contextual-icon-label">'+esc(label)+'</span></button>';
}
let dismiss=()=>{};
export const dismissActionTooltip=()=>dismiss();
export function mountActionTooltips(){
 const tooltip=document.createElement('div');tooltip.id='action-tooltip';tooltip.className='action-tooltip';tooltip.role='tooltip';tooltip.popover='manual';document.body.append(tooltip);
 let anchor,timer,blocked,hovered,moving=false,pointerFocus=false;
 const sidebarSelector='#household-income-toggle,#view-sidebar-toggle';
 const held=new Set();
 const hold=button=>{if(button?.matches(sidebarSelector)){held.add(button);button.setAttribute('data-pointer-dismissed','');}};
 // Reparenting a toggle can synthesize pointerout/over without a real mouse
 // movement. Only a physical exit followed by re-entry rearms pointer help.
 document.addEventListener('pointermove',event=>{
  if(moving)return;
  for(const button of held)if(!button.contains(event.target)){
   held.delete(button);button.removeAttribute('data-pointer-dismissed');
  }
 });
 const hide=()=>{clearTimeout(timer);anchor?.removeAttribute('aria-describedby');anchor=null;if(tooltip.matches(':popover-open'))tooltip.hidePopover();};
 dismiss=hide;
 const show=button=>{if(!button.isConnected||blocked===button||held.has(button)||(moving&&button.matches('#household-income-toggle,#view-sidebar-toggle')))return;hide();anchor=button;tooltip.replaceChildren();const title=document.createElement('div');title.className='help-title';const glyph=button.querySelector('svg');if(glyph)title.append(glyph.cloneNode(true));const strong=document.createElement('strong');strong.textContent=button.dataset.actionTip;title.append(strong);tooltip.append(title);const detail=actionExplanation(button.dataset.actionTip);if(detail){const p=document.createElement('p');p.textContent=detail;tooltip.append(p);}button.setAttribute('aria-describedby',tooltip.id);tooltip.showPopover();positionTooltip(tooltip,button);};
 // Pointer focus must not bypass the hover delay or reopen help after a toggle click.
 document.addEventListener('pointerdown',event=>{pointerFocus=true;const button=event.target.closest('[data-action-tip]');if(button){hold(button);blocked=button;hide();}},true);
 document.addEventListener('keydown',()=>{pointerFocus=false;},true);
 window.addEventListener('sidebar-motion',event=>{
  moving=event.detail.active;
  if(moving)hide();
  else if(hovered?.isConnected&&!held.has(hovered)&&hovered.matches(':hover')){
   clearTimeout(timer);const button=hovered;timer=setTimeout(()=>{if(hovered===button)show(button);},500);
  }
 });
 document.addEventListener('pointerover',event=>{const button=event.target.closest('[data-action-tip]');if(event.pointerType==='touch'||!button||held.has(button)||button.contains(event.relatedTarget))return;hovered=button;clearTimeout(timer);timer=setTimeout(()=>{if(hovered===button)show(button);},500);});
 document.addEventListener('pointerout',event=>{const button=event.target.closest('[data-action-tip]');if(button&&!button.contains(event.relatedTarget)){hovered=null;if(blocked===button)blocked=null;clearTimeout(timer);timer=setTimeout(hide,150);}});
 tooltip.addEventListener('pointerenter',()=>clearTimeout(timer));tooltip.addEventListener('pointerleave',()=>{hide();});
 document.addEventListener('focusin',event=>{if(!pointerFocus&&!moving&&event.target.matches('[data-action-tip]')){held.delete(event.target);event.target.removeAttribute('data-pointer-dismissed');blocked=null;show(event.target);}else hide();});
 document.addEventListener('focusout',event=>{if(event.target===anchor)hide();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&anchor){blocked=anchor;hide();}});
 document.addEventListener('click',event=>{const button=event.target.closest('[data-action-tip]');if(button){hold(button);blocked=button;}hide();});window.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);
}
