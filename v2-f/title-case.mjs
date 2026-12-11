// Presentation-only casing for interface titles; saved financial and personal names are excluded.
const smallWords=new Set(['a','an','and','as','at','but','by','for','from','in','into','nor','of','on','or','per','the','to','via','with']);
export function titleCase(value){
 const words=[...value.matchAll(/[A-Za-z][A-Za-z’']*/g)];let index=0;
 return value.replace(/[A-Za-z][A-Za-z’']*/g,word=>{
  const current=index++,lower=word.toLowerCase();
  if(current>0&&current<words.length-1&&smallWords.has(lower))return lower;
  return word[0].toUpperCase()+word.slice(1);
 });
}
const selector='h1,h2,h3,h4,h5,h6,.entry-column-label,#budget-period-label,#opening-title,.entry-jump-links > span,.help-title strong,#entry-tooltip > strong';
export function enhanceTitleCase(root=document){
 const titles=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];
 for(const element of titles){
  if(element.closest('.income-source-heading,.income-entry-title,[data-income-group] > summary,[data-user-title]'))continue;
  const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);let text;
  while(text=walker.nextNode()){
   if(text.parentElement.closest('button,input,svg,time'))continue;
   const next=titleCase(text.textContent);if(next!==text.textContent)text.textContent=next;
  }
 }
}
