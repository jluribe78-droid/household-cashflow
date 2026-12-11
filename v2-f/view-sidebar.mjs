import {sidebarMotion} from './panel-motion.mjs?release=1.6.0';
// View navigation is independent of the income inspector; neither changes ledger state.
const chromeIcon=collapse=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="'+(collapse?'M3 5h13M3 12h11M3 19h13M22 7l-5 5 5 5':'M10 5h11M12 12h9M10 19h11M3 7l5 5-5 5')+'"/></svg>';
export const incomePanelIcon=expanded=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M15 4v16"/>'+(expanded?'<path d="M18 8v8"/>':'')+'</svg>';
const paths={Overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',Entries:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01"/>','Credit & debt':'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>','Category budgets':'<path d="M4 4h7l9 9-7 7-9-9Z"/><circle cx="8" cy="8" r="1"/>','Income scenarios':'<path d="M4 20V10M10 20V4M16 20v-8M22 20V7"/>'};
export const viewIcon=name=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
export const sidebarMarkup=items=>{
 const nodes=new DOMParser().parseFromString('<div>'+items+'</div>','text/html');
 const buttons=[...nodes.querySelectorAll('[data-tab]')];
 const monthly=buttons.filter(b=>b.dataset.tab!=='Credit & debt').map(b=>b.outerHTML).join('');
 const accounts=buttons.filter(b=>b.dataset.tab==='Credit & debt').map(b=>b.outerHTML).join('');
 return '<aside id="view-sidebar" aria-label="Your budget navigation" hidden><nav aria-label="Budget views"><div class="view-navigation-group" role="group" aria-labelledby="monthly-navigation-label"><h3 id="monthly-navigation-label">Monthly planning</h3>'+monthly+'</div><div class="view-navigation-group" role="group" aria-labelledby="accounts-navigation-label"><h3 id="accounts-navigation-label">Accounts</h3>'+accounts+'</div></nav></aside>';
};
let expanded=false,closing=false,motion;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function place(){
 const panel=document.getElementById('view-sidebar'),toggle=document.getElementById('view-sidebar-toggle');
 if(!panel||!toggle)return;
 panel.hidden=!expanded&&!closing;
 panel.removeAttribute('data-preview');
 document.body.toggleAttribute('data-navigation-pinned',expanded);
 const label=expanded?'Collapse navigation':'Show navigation';
 toggle.setAttribute('aria-expanded',String(expanded));toggle.setAttribute('aria-label',label);toggle.dataset.actionTip=label;
 if(toggle.dataset.pinned!==String(expanded)){toggle.innerHTML=chromeIcon(expanded);toggle.dataset.pinned=String(expanded);}
}
function toggleNavigation(){
 const panel=document.getElementById('view-sidebar');if(!panel)return;
 const from=panel.hidden?0:panel.getBoundingClientRect().height;
 const opacity=panel.hidden?0:getComputedStyle(panel).opacity;
 motion?.cancel();motion=undefined;
 expanded=!expanded;closing=!expanded&&!reduced.matches;
 sidebarMotion('navigation',!reduced.matches);place();
 if(reduced.matches){closing=false;place();return;}
 const compact=matchMedia('(max-width: 980px)').matches;
 const end=expanded?panel.getBoundingClientRect().height:0;
 motion=panel.animate(compact?[{height:from+'px',opacity,overflow:'clip'},{height:end+'px',opacity:expanded?1:0,overflow:'clip'}]:[{opacity},{opacity:expanded?1:0}],{duration:200,easing:'cubic-bezier(.2,0,.38,.9)'});
 motion.onfinish=()=>{motion=undefined;closing=false;place();sidebarMotion('navigation',false);};
 if(!expanded)document.getElementById('view-sidebar-toggle').focus({preventScroll:true});
}
export function mountViewSidebar(){place();}
document.addEventListener('click',e=>{if(e.target.closest('#view-sidebar-toggle'))toggleNavigation();});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.defaultPrevented&&expanded&&!document.querySelector('dialog[open]')&&document.getElementById('view-sidebar')?.contains(e.target)){
  e.preventDefault();toggleNavigation();
 }
});
reduced.addEventListener('change',()=>{if(reduced.matches){motion?.finish();closing=false;place();sidebarMotion('navigation',false);}});
