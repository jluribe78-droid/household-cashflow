// Change layout once; animate browser snapshots instead of relaying out the
// ledger on every frame. Each sidebar keeps its existing, accessible button.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const moving=new Set();
let current,sequence=0;
export function sidebarMotion(name,active){
 if(active)moving.add(name);else moving.delete(name);
 document.documentElement.toggleAttribute('data-sidebar-motion',moving.size>0);
 dispatchEvent(new CustomEvent('sidebar-motion',{detail:{active:moving.size>0}}));
}
export function stopPanelMotion(){
 sequence++;
 current?.skipTransition?.();current=undefined;
 document.querySelectorAll('[data-sidebar-transition-name]').forEach(node=>{
  node.style.viewTransitionName='';node.removeAttribute('data-sidebar-transition-name');
 });
 for(const name of [...moving])sidebarMotion(name,false);
}
export function transitionSidebar(name,change){
 stopPanelMotion();
 if(reduced.matches||!document.startViewTransition){
  change();return;
 }
 const ticket=sequence;
 const selectors=name==='income'?
  [['.expenses-panel','budget-ledger'],['#household-income-panel','budget-income'],['#household-income-toggle','budget-income-toggle']]:
  [['#view > .view-content','budget-content'],['#view-sidebar','budget-navigation'],['#view-sidebar-toggle','budget-navigation-toggle']];
 for(const [selector,value] of selectors){
  const node=document.querySelector(selector);if(!node)continue;
  node.style.viewTransitionName=value;node.setAttribute('data-sidebar-transition-name','');
 }
 sidebarMotion(name,true);
 let applied=false;
 const apply=()=>{if(!applied){applied=true;change();}};
 try{
  const transition=document.startViewTransition(apply);current=transition;
  // A capture can be skipped (background tab, interruption, unsupported image).
  // The layout change still runs once, and cleanup never leaves a stuck state.
  transition.ready.catch(()=>{});
  transition.updateCallbackDone.catch(()=>{});
  transition.finished.catch(()=>{}).finally(()=>{
   if(ticket!==sequence)return;
   apply();current=undefined;
   document.querySelectorAll('[data-sidebar-transition-name]').forEach(node=>{
    node.style.viewTransitionName='';node.removeAttribute('data-sidebar-transition-name');
   });
   sidebarMotion(name,false);
  });
 }catch{
  apply();stopPanelMotion();
 }
}
reduced.addEventListener('change',()=>{if(reduced.matches)stopPanelMotion();});
