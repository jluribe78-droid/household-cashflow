import {budgetCloud} from '../v2-d/sync-store.mjs';
import config from '../v2-d/sync-config.mjs';
import {inspectCloudBudget} from './cloud-check.mjs?release=1.6.2';
const q=id=>document.getElementById(id),form=q('check-form');let online,local;
function download(value,name){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
q('download-online').onclick=()=>online&&download(online,'household-online-private.json');
q('download-local').onclick=()=>local&&download(local,'household-browser-private.json');
form.onsubmit=async event=>{
 event.preventDefault();q('check-result').hidden=true;online=undefined;const submit=form.querySelector('button');submit.disabled=true;q('check-status').textContent='Checking saved online budget…';
 try{
  const raw=localStorage.getItem('household-budget-v2-option-d');local=raw?JSON.parse(raw):null;
  const password=form.elements.password.value;form.elements.password.value='';
  const result=await inspectCloudBudget({cloud:budgetCloud(config),email:form.elements.email.value,password,local});
  if(!result.exists){q('check-status').textContent='No saved online budget was returned for this account. Nothing was uploaded or replaced.';return;}
  online=result.budget;q('check-match').textContent=result.matches?'The online budget and this browser’s budget match exactly.':'Your saved online budget is present. It differs from this browser’s copy.';
  const facts=[['Online revision',result.revision],['Online saved months',result.online.months],['Online entries',result.online.entries],['Latest online month',result.online.latestMonth??'None'],['Browser saved months',result.local.months],['Browser entries',result.local.entries]];
  q('check-summary').replaceChildren(...facts.flatMap(([label,value])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=String(value);return [dt,dd];}));q('download-local').hidden=!local;q('check-result').hidden=false;q('check-status').textContent='Read-only check complete. No budget was changed.';
 }catch{q('check-status').textContent='Could not check the online budget. Check your account details and connection. No budget was uploaded or replaced.';}
 finally{form.elements.password.value='';submit.disabled=false;}
};
