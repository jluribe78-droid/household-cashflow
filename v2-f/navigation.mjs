const paths={calendar:'<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/><circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none"/>',transfer:'<path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/>',timeline:'<path d="M8 6h12M8 12h12M8 18h12M3 6h.01M3 12h.01M3 18h.01"/>'};
export const navigationIcon=kind=>'<svg class="navigation-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[kind]+'</svg>';
let highlighted=[],timer;
export function arriveAt(target,{block='start',companions=[]}={}){
 if(!target?.isConnected)return;
 clearTimeout(timer);highlighted.forEach(node=>node.classList.remove('navigation-arrival'));
 highlighted=[...new Set([target,...companions])].filter(node=>node?.isConnected);
 if(!target.hasAttribute('tabindex')&&!target.matches('a[href],button,input,select,textarea,summary'))target.setAttribute('tabindex','-1');
 target.focus({preventScroll:true});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // A sticky heading's current rectangle is not its original section position.
 const anchor=target.matches('h3[id^="expenses-"]')?target.closest('.entry-group'):target;
 (anchor??target).scrollIntoView({block,inline:'nearest',behavior:reduced?'instant':'smooth'});
 highlighted.forEach(node=>node.classList.add('navigation-arrival'));
 timer=setTimeout(()=>{highlighted.forEach(node=>node.classList.remove('navigation-arrival'));highlighted=[];},1800);
}
