import {enhanceTitleCase} from "./title-case.mjs?release=1.6.0";
import {icon} from './icons.mjs?release=1.6.0';
const selector='button, summary, select';
const iconOnly=button=>!!button.querySelector('svg')&&!button.textContent.trim();
function classify(element){
 if(element.matches('select'))return ['picker','regular'];
 if(element.matches('summary')){
  if(element.closest('.month-picker'))return ['month','heading'];
  if(element.closest('.month-actions-menu'))return ['icon','structural'];
  if(element.closest('.budget-settings'))return ['utility','regular'];
  if(element.closest('.income-settings'))return ['disclosure','compact'];
  return ['disclosure',element.parentElement.matches('.income-group')?'heading':'compact'];
 }
 if(element.matches('.inline-cell'))return ['value','inherit'];
 if(element.matches('.filter-chip'))return ['chip','compact'];
 if(element.matches('.entry-help'))return ['help','compact'];
 if(element.matches('[data-tab]'))return ['tab','regular'];
 if(element.closest('.desktop-date-picker'))return [element.hasAttribute('data-month-step')?'icon':'date','compact'];
 if(element.matches('.month-step'))return ['icon','compact'];
 if(iconOnly(element))return ['icon',element.matches('.dialog-close,.desktop-date-trigger,#household-income-toggle,#household-income-close,#view-sidebar-toggle,#view-sidebar-close,#back-to-top,#notice-dismiss')?'structural':'compact'];
 if(element.closest('.action-menu-panel'))return ['menu','regular'];
 if(element.matches('[data-new-member]'))return ['disclosure-button','compact'];
 if(element.matches('[data-format]'))return ['format','compact'];
 if(element.matches('[data-confirm-remove]'))return ['danger','regular'];
 if(element.matches('[data-request-remove]'))return ['danger-quiet','regular'];
 if(element.matches('.primary'))return ['primary','regular'];
 if(element.matches('.danger-button'))return ['danger','regular'];
 if(element.matches('.contextual-outline'))return ['secondary','compact'];
 if(element.matches('.ledger-quiet,.quick-clear,.filter-chip,.transfer-row-action'))return ['quiet','compact'];
 if(element.matches('#entry-filters'))return ['secondary','compact'];
 if(element.matches('.secondary'))return ['secondary','regular'];
 if(element.closest('.dialog-actions,.planner-dialog-actions'))return ['quiet','regular'];
 if(element.closest('dialog'))return [element.matches('[type="submit"]')?'secondary':'quiet','compact'];
 if(element.matches('.tertiary'))return ['quiet','compact'];
 return ['secondary','regular'];
}
export function enhanceControls(root=document){
 enhanceTitleCase(root);
 const controls=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];
 for(const element of controls){
  if(element.matches('#notice-dismiss')&&!element.querySelector('[data-icon="close"]'))element.innerHTML=icon('close',20);
  const [kind,size]=classify(element);
  if(element.dataset.control!==kind)element.dataset.control=kind;
  if(element.dataset.controlSize!==size)element.dataset.controlSize=size;
  if(kind==='icon'&&element.getAttribute('aria-label')){
   if(!element.dataset.actionTip)element.dataset.actionTip=element.getAttribute('aria-label');
   element.removeAttribute('title');
  }
  if(element.matches('summary')&&kind==='disclosure'){
   if(!element.querySelector(':scope > .disclosure-glyph')){
    const inlineMenu=element.closest('.income-settings');
    element.insertAdjacentHTML(inlineMenu?'beforeend':'afterbegin',icon('chevron',16));
    (inlineMenu?element.lastElementChild:element.firstElementChild).classList.add('disclosure-glyph');
   }
  }
  if(kind==='utility'&&!element.querySelector(':scope > .menu-caret')){
   element.insertAdjacentHTML('beforeend',icon('chevron',16));element.lastElementChild.classList.add('menu-caret');
  }
  if(kind==='disclosure-button'&&!element.querySelector(':scope > .disclosure-glyph')){
   element.insertAdjacentHTML('afterbegin',icon('chevron',16));element.firstElementChild.classList.add('disclosure-glyph');
  }
 }
}
export function observeControls(){
 enhanceControls();
 // Observe inserted controls only; no financial state, attribute or layout observation.
 const observer=new MutationObserver(records=>{
  const roots=new Set(records.flatMap(record=>[...record.addedNodes]).filter(node=>node.nodeType===1&&!node.matches('svg,path,circle,rect,option')));
  for(const root of roots)if(root.isConnected)enhanceControls(root);
 });
 observer.observe(document.body,{childList:true,subtree:true});return observer;
}
