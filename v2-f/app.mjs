import {colombiaCost} from './colombia-cost.mjs?release=1.9.4';
import {balanceBreakdown} from './balance-breakdown.mjs?release=1.9.4';
import {correctionMonths,reopenForCorrection} from './history-correction.mjs?release=1.8.0';
import {monthDeletionBlock,deleteMonthPlan,draftFromLatestPlan} from './month-plan.mjs?release=1.9.4';
import {mobileExpenseItems,mobileExpenseChange,updateExpenseCredit} from './mobile-expense-model.mjs?release=1.7.0';
import {createMobileExpenses} from './mobile-expenses-ui.mjs?release=1.8.0';
import {transitionSidebar,stopPanelMotion} from "./panel-motion.mjs?release=1.6.3";
import {illustratedHelp} from "./illustrated-help.mjs?release=1.6.0";
import {mountBudgetPeriod} from "./budget-period.mjs?release=1.6.0";
import {mountBackToTop} from "./back-to-top.mjs?release=1.6.0";
import {sidebarMarkup,mountViewSidebar,viewIcon,incomePanelIcon} from "./view-sidebar.mjs?release=1.6.3";
import {icon} from "./icons.mjs?release=1.6.0";
import {enhanceControls,observeControls} from "./control-system.mjs?release=1.6.0";
import { navigationIcon, arriveAt } from "./navigation.mjs?release=1.6.0";
import { restoreBudget as restore } from "./debt-model.mjs?release=1.6.0";
import { createDebtTracker } from "./debt-ui.mjs?release=1.6.0";
import { positionTooltip } from "./tooltip-placement.mjs?release=1.6.0";
import { emptyFilters, filterCount, sortOptions, tableView } from "./table-view.mjs?release=1.6.0";
import { contextualIcon, dismissActionTooltip, mountActionTooltips } from "./action-controls.mjs?release=1.6.4";
import { cashShortfalls } from "./cash-explanation.mjs?release=1.9.5";
import { enhanceDateFields } from "./date-picker.mjs?release=1.6.0";
import { calendarWeeks, entryStatus } from "../v2-d/month-calendar.mjs";
import { formatNoteSelection, noteLimit, renderEntryNote } from "../v2-d/entry-notes.mjs";
import { budgetCloud } from "../v2-d/sync-store.mjs";
import { budgetSync } from "../v2-d/sync-controller.mjs";
import { defaultSchoolPay, schoolEstimatePrefix } from "../v2-d/school-paycheck.mjs";
import { entryForecast } from "../v2-d/entry-forecast.mjs?release=1.9.5";
import { copProjection, copCoverageWithoutNewFunds } from "../v2-d/remittance-planner.mjs?release=1.9.4";
import { plannerMarkup, mountPlanner } from "../v2-d/remittance-ui.mjs?release=1.9.4-cash";
import { getReferenceRate, trmDay, trmSource } from "../v2-d/reference-rate.mjs";
import {validatePostingChange, reviewMonth, monthCsv} from "../v2-d/ledger.mjs?preview=remittance-forecast-choice";
import {blank,row,id,report,canSkipRemittance,draftMonth,nextMonth,netEstimate,applyScenario,schedules,currencies,generated,occurrences,incomeGroups,incomeSource,incomeSources,incomePerson,markerCadence,seedSpouseForecast,backupPaycheckEstimate,refreshSchoolEstimates,usesSchoolCalendar} from "../v2-d/model.mjs?release=1.9.4";
import syncConfig from "../v2-d/sync-config.mjs";
const $=id=>document.getElementById(id);
const phoneLayout=matchMedia("(max-width: 640px)");
let mobileFullBudget=false;
const shortfallDemo=new URLSearchParams(location.search).get("demo")==="shortfall";
// Continue the production ledger in place; preview fixtures never replace it.
const key="household-budget-v2-option-d";
const optionCKey="household-budget-v2-option-c";
const hasOptionC=()=>{try{return Boolean(localStorage.getItem(optionCKey));}catch{return false;}};
const salaryDefaults=["Not set","Every two weeks"];
const salaryCadence=(group)=>state.salaryCadences?.[incomeGroups.indexOf(group)]??salaryDefaults[incomeGroups.indexOf(group)]??"Not set";
const streams=()=>[
 ...incomeSources,
 ...(state.incomeStreams??[])
];
const archivedSources=()=>new Set(state.archivedIncomeSources??[]);
const streamName=id=>streams().find(s=>s.id===id)?.name??"Other income";
const people=()=>[...new Set([...(state.householdMembers??[]),
 ...Object.values(state.rules).map(rule=>incomePerson(rule.template)).filter(Boolean),
 ...Object.values(state.months).flatMap(m=>m.rows).filter(r=>r.kind==="income").map(incomePerson).filter(Boolean)])];
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cash=(v,c)=>v===null?"—":new Intl.NumberFormat("en-US",{style:"currency",currency:c,currencyDisplay:"narrowSymbol",maximumFractionDigits:c==="USD"?2:0}).format(v)+" "+c;
const rateLabel=(sent,received,actual=false)=>sent>0&&received!==null?'<small class="rate-help">'+new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(received/sent)+' COP/USD'+(actual?' · Provider':'')+
 entryHelp(actual?"posted provider exchange rate":"estimated exchange rate",actual?"COP received divided by USD sent. The fee is separate.":"Estimated COP divided by planned USD sent. The fee is separate.")+'</small>':"";
const tone=(value,cls)=>'<span class="'+cls+'-tone">'+value+'</span>';
const movement=(kind,label,iconOnly=false,detail="")=>{
 const path={income:"M8 3v10m-4-4 4 4 4-4",expense:"M8 13V3m-4 4 4-4 4 4",remittance:"M3 5h10m-3-3 3 3-3 3m3 3H3m3-3-3 3 3 3"}[kind];
 return '<span class="movement-label '+kind+'-tone"><span class="movement-icon" '+(iconOnly?'role="img" aria-label="'+esc(label)+'" title="'+esc(label)+'"':'aria-hidden="true"')+'>'+
 '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg></span>'+
 (iconOnly?"":'<span>'+esc(label)+(detail?'<span class="movement-detail"> '+esc(detail)+'</span>':"")+'</span>')+'</span>';
};
const countryFlag=cc=>'<span class="country-flag" aria-hidden="true"><img src="./icons/'+(cc==="USD"?"us":"co")+'.svg" width="28" height="20" alt=""></span>';
const countryHeading=cc=>countryFlag(cc)+" "+(cc==="USD"?"United States · USD":"Colombia · COP");
const currencyJump=(cc,country)=>'<a class="nav-shortcut" href="#expenses-'+cc.toLowerCase()+'" aria-label="Jump to '+country+' · '+cc+'">'+
 countryFlag(cc)+'<span><span class="entry-jump-detail">'+country+' · </span>'+cc+'</span></a>';
const expenseCadence=r=>r.cadenceChoice==="One time"?null:markerCadence(r.marker)??(r.source?"Monthly":null);
const repeatLabel=(r,value)=>value==="One time"&&r.kind==="expense"?"One-time expense":value;
const repeatValue=r=>state.rules[r.rule]?.frequency??(r.kind==="expense"?expenseCadence(r):null)??"One time";
const monthName=k=>new Date(k+"-15T12:00:00").toLocaleDateString("en-US",{month:"long",year:"numeric"});
const paydayLabel=date=>new Date(date+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric"});
const isIncome=r=>r.kind==="income";
const incomeSchedules=person=>Object.entries(state.rules).filter(([,rule])=>
 isIncome(rule.template)&&incomePerson(rule.template)===person);
const firstScheduledDate=(rule,start)=>{
 if(rule.anchor>=start+"-01")return rule.anchor;
 let period=start;
 for(let i=0;i<12;i++,period=nextMonth(period)){
  const [date]=occurrences(rule,period);
  if(date)return date;
 }
 return "";
};
const byPayday=(a,b)=>a.due.localeCompare(b.due);
const localDay=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
const entryAnchor=()=>location.hash.startsWith("#income-entry-")?location.hash.slice(1):["#cash-flow-timeline","#expenses-usd","#expenses-cop","#expenses-remittances","#today-usd","#today-cop"].includes(location.hash)?location.hash.slice(1):"";
let referenceRate=null, referenceRequest=null, referenceChecked=0, referenceDay="";
const postingTrmRequests=new Map();
const postingTrmRates=new Map();
const postingTrmRetries=new Map();
let searchedMonth, entryQuery="", tableFilters=emptyFilters(), tableSort="date-asc";
const tableViewKey="household-table-view-"+(shortfallDemo?"sample":"live");
try{
 const saved=JSON.parse(sessionStorage.getItem(tableViewKey));
 if(saved){
  entryQuery=typeof saved.query==="string"?saved.query.slice(0,256):"";
  tableSort=Object.hasOwn(sortOptions,saved.sort)?saved.sort:"date-asc";
  tableFilters={...emptyFilters(),...saved.filters};
  if(!["all","usd","cop","remittances"].includes(tableFilters.scope))tableFilters.scope="all";
  for(const field of ["types","statuses","payments","attention"])tableFilters[field]=Array.isArray(tableFilters[field])?tableFilters[field].filter(value=>typeof value==="string"):[];
  for(const field of ["from","through"])if(!/^\d{4}-\d{2}-\d{2}$/.test(tableFilters[field]))tableFilters[field]="";
  tableFilters.undated=tableFilters.undated===true;
  searchedMonth=typeof saved.month==="string"?saved.month:undefined;
 }
}catch{}
const tableMetadata=new Map();
let viewSequence=0;
let state=blank(),tab=entryAnchor()?"Entries":"Overview",month,selected=[];
function syncIncomeActions(panel){
 const group=panel?.querySelector('.income-source-actions'),add=group?.querySelector(':scope > .income-add');
 if(!group||!add||panel.hidden)return;
 const width=group.getBoundingClientRect().width,buttonWidth=add.getBoundingClientRect().width;
 for(const [key,value] of [['--income-actions-width',width+'px'],['--income-add-width',buttonWidth+'px']])if(group.style.getPropertyValue(key)!==value)group.style.setProperty(key,value);
}
const incomeActionsObserver=new ResizeObserver(entries=>{for(const {target} of entries)syncIncomeActions(target);});
const toolbarObserver=new ResizeObserver(([entry])=>{
 const toolbar=entry?.target;
 if(toolbar?.isConnected){
  const height=toolbar.offsetHeight+"px";
  if(toolbar.parentElement.style.getPropertyValue('--expenses-toolbar-height')!==height)toolbar.parentElement.style.setProperty("--expenses-toolbar-height",height);
 }
});
if(!shortfallDemo){
 try{const raw=localStorage.getItem(key);if(raw)state=restore(JSON.parse(raw));}catch{}
}
const paymentGroups=cc=>cc==="COP"?
 [["COL · Credit cards",state.colombiaCards??[]],["COL · Credit lines",state.colombiaCreditLines??[]]]:
 [["US · Credit cards",state.cards??[]]];
const canCorrectCoverage=r=>r.kind==="expense"&&!r.cardPlan?.posted&&
 !(r.actual!==null&&state.months[(r.actualDate||r.due).slice(0,7)]?.closed);
const keys=()=>Object.keys(state.months).sort();
month=phoneLayout.matches&&state.months[localDay().slice(0,7)]?localDay().slice(0,7):keys()[0];
let noticeTimer;
function dismissNotice(){
 clearTimeout(noticeTimer);
 $("notice").hidden=true;
 $("notice-status").textContent="";
 $("notice-alert").textContent="";
}
function notify(title,message,kind="warning"){
 dismissNotice();
 const notice=$("notice");
 notice.dataset.kind=kind;
 $("notice-icon").textContent=kind==="success"?"✓":"!";
 $("notice-title").textContent=title;
 $("notice-message").textContent=message;
 notice.hidden=false;
 $(kind==="success"?"notice-status":"notice-alert").textContent=title+". "+message;
 if(kind==="success"){
  const headerBottom=document.querySelector(".app-header").getBoundingClientRect().bottom;
  notice.style.setProperty("--notice-top",Math.max(12,headerBottom+12)+"px");
  noticeTimer=setTimeout(()=>{if(!notice.contains(document.activeElement))dismissNotice();},6000);
 }
}
$("notice-dismiss").onclick=dismissNotice;
const save=()=>{
 if(shortfallDemo)return true;
 try{
  localStorage.setItem(key,JSON.stringify(state));
  if(!$("notice").hidden&&$("notice").dataset.kind==="storage")dismissNotice();
  return true;
 }catch{
  notify("Changes could not be saved","Export a JSON backup before closing or reloading this page.","storage");
  return false;
 }
};
const seededSpouse=seedSpouseForecast(state);
if(refreshSchoolEstimates(state)||seededSpouse)save();
const schoolEstimated=r=>r.note?.startsWith(schoolEstimatePrefix);
const estimatedPaycheck=r=>schoolEstimated(r)||r.note===backupPaycheckEstimate;
let sync;
const update=()=>{const saved=save();render();if(saved)void sync?.reconcile();return saved;};
const button=(label,action,cls="")=>'<button type="button" class="'+cls+'" data-action="'+action+'">'+(!label.includes('<')&&['add:income','add:expense','allocation','scenario'].includes(action)?icon('add'):'')+label+'</button>';
function rowIcon(kind,action,name){
 const remove=kind==="remove";
 const label=(remove?"Remove ":"Edit ")+name;
 return '<button type="button" class="tertiary icon-edit row-icon'+(remove?' icon-remove':'')+'" data-action="'+esc(action)+'" aria-label="'+esc(label)+'" data-action-tip="'+esc(label)+'">'+icon(remove?'remove':'edit')+'</button>';
}
const rowActions=content=>'<div class="entry-row-actions" role="group" aria-label="Row actions">'+content+'</div>';
const options=(values,value)=>values.map(v=>'<option'+(v===value?' selected':'')+'>'+esc(v)+'</option>').join("");
function coverageOptions(cc,selected,retained){
 const groups=paymentGroups(cc);
 const available=groups.flatMap(([,names])=>names);
 return options(["Cash"],selected)+groups.filter(([,names])=>names.length).map(([label,names])=>
  '<optgroup label="'+label+'">'+options(names,selected)+'</optgroup>').join("")+
  (retained&&!available.includes(retained)?options([retained],selected):"");
}
const input=(label,name,value,type="text",extra="")=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const number=(label,name,value,extra="")=>input(label,name,value,"number",'step="any" '+extra);
const select=(label,name,values,value)=>'<label>'+label+'<select name="'+name+'">'+options(values,value)+'</select></label>';
const n=(d,k)=>d.get(k)===""||d.get(k)===null?null:Number(d.get(k));
const table=(headers,rows,cls="",label="Budget table",footer="")=>{
 const timeline=cls==="entries-table";
 const role=name=>timeline?' role="'+name+'"':"";
 return (timeline?'<div class="sticky-table-frame"><div class="sticky-table-head" aria-hidden="true" inert><div></div></div>':"")+'<div class="scroll" tabindex="0" role="region" aria-label="'+esc(label)+'"><table class="'+cls+'"'+role("table")+
  '><thead'+role("rowgroup")+'><tr'+role("row")+'>'+headers.map(x=>'<th scope="col"'+role("columnheader")+'>'+x+'</th>').join("")+
  '</tr></thead><tbody'+role("rowgroup")+'>'+rows+'</tbody>'+(footer?'<tfoot'+role("rowgroup")+'>'+footer+'</tfoot>':"")+'</table></div>'+(timeline?'</div>':"");
};
const tr=cells=>'<tr>'+cells.map(c=>'<td>'+c+'</td>').join("")+'</tr>';
const metric=(k,v)=>'<dt>'+k+'</dt><dd>'+v+'</dd>';
function monthChoices(all,year){
 return Array.from({length:12},(_,index)=>{
  const key=year+"-"+String(index+1).padStart(2,"0");
  const label=new Date(key+"-15T12:00:00").toLocaleDateString("en-US",{month:"short"});
  return '<button type="button" data-month="'+key+'" aria-label="'+monthName(key)+'"'+(key===month?' aria-current="date"':"")+(all.includes(key)?"":" disabled")+'>'+label+'</button>';
 }).join("");
}
function monthSwitcher(all){
 if(!month)return "";
 const index=all.indexOf(month), year=month.slice(0,4);
 const m=state.months[month];
 const monthLabel=monthName(month);
 const monthShortLabel=monthLabel.replace(/ \d{4}$/, "");
 const years=[...new Set(all.map(key=>key.slice(0,4)))].reverse();
 const chevron=direction=>icon({prev:'chevron-left',next:'chevron-right',down:'chevron'}[direction],16).replace('class="action-glyph"','class="action-glyph month-chevron"');
 const step=(direction,key)=>'<button type="button" class="month-step" data-month="'+(key??"")+'" data-step="'+direction+'" aria-label="'+(direction==="prev"?"Previous saved month":"Next saved month")+'"'+(key?"":" disabled")+'>'+chevron(direction)+'</button>';
 return '<div class="month-navigation"><div class="month-switcher" role="group" aria-label="Saved month navigation">'+step("prev",all[index-1])+
 '<details class="month-picker"><summary id="month-picker-trigger" aria-label="'+esc(monthName(month)+", choose a saved month")+'"><span class="budget-month-title"><span class="period-month-full">'+monthName(month)+'</span><span class="period-month-short">'+new Date(month+"-15T12:00:00").toLocaleDateString("en-US",{month:"short",year:"numeric"})+'</span>'+chevron("down")+'</span></summary>'+
 '<div class="month-picker-panel"><label>Year <select id="month-picker-year">'+options(years,year)+'</select></label>'+
 '<div class="month-picker-grid" id="month-picker-grid">'+monthChoices(all,year)+'</div></div></details>'+
 step("next",all[index+1])+'</div>'+
 '<details class="month-actions-menu"><summary aria-label="Month actions for '+esc(monthLabel)+'" title="Month actions"><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="10" r="1.3"/><circle cx="10" cy="10" r="1.3"/><circle cx="16" cy="10" r="1.3"/></svg></summary>'+
 '<div class="month-picker-panel month-action-panel action-menu-panel" role="group" aria-labelledby="month-actions-label"><strong id="month-actions-label">'+esc(monthLabel)+'</strong>'+
 button("Export "+monthShortLabel+" as CSV","export-month","tertiary")+(!m.closed&&index===0?button("Edit opening balances","opening","tertiary"):"")+
 '<div class="month-state-actions">'+
 button((m.closed?"Reopen ":"Close ")+monthShortLabel,m.closed?"reopen":"close","tertiary")+button("Delete "+monthShortLabel+" plan","delete-month","tertiary danger-button")+
 '</div></div></details></div><div class="month-tools">'+button("Plan "+monthName(nextMonth(all.at(-1))),"new","secondary plan-next")+'</div>';
}
function addDialogClose(dialog, heading){
 const close=document.createElement("button");
 close.type="button";
 close.className="tertiary dialog-close";
 close.setAttribute("aria-label","Close dialog");
 close.innerHTML=icon('close',20);
 close.onclick=()=>dialog.close();
 heading.append(close);
}
const form=(title,body,onSave,cta="Save",remove=null,ctaClass="primary",d=$("dialog"))=>{
 const titleId=d.getAttribute("aria-labelledby");
 const errorId=d.id==="dialog"?"form-error":"card-settings-error";
 d.innerHTML='<form class="budget-form"><div class="dialog-heading"><h2 id="'+titleId+'">'+title+'</h2></div><div class="dialog-body">'+body+'</div>'+
 '<p id="'+errorId+'" class="danger" role="alert"></p>'+
 (remove?'<div class="remove-confirm" hidden><strong>Remove this entry?</strong><p>'+esc(remove.message)+'</p><div class="actions"><button type="button" class="tertiary" data-keep-entry>Keep entry</button><button type="button" class="danger-button" data-confirm-remove>Remove entry</button></div></div>':"")+
 '<div class="dialog-actions">'+(remove?'<button type="button" class="tertiary danger-button" data-request-remove>Remove entry</button>':"")+
 '<div class="actions dialog-save"><button type="button" class="tertiary" data-dialog-cancel>Cancel</button><button class="'+ctaClass+'" type="submit">'+cta+'</button></div></div></form>';
 d.querySelector("[data-dialog-cancel]").onclick=()=>d.close();
 d.querySelector("form").onsubmit=e=>{e.preventDefault();try{const persist=onSave(new FormData(e.currentTarget));d.close();if(persist!==false)update();}catch(err){$(errorId).textContent=err.message;}};
 if(remove){
  const prompt=d.querySelector(".remove-confirm"), toggle=d.querySelector("[data-request-remove]");
  const normal=d.querySelector(".dialog-actions");
  toggle.onclick=()=>{prompt.hidden=false;normal.hidden=true;d.querySelector("[data-keep-entry]").focus();};
  d.querySelector("[data-keep-entry]").onclick=()=>{prompt.hidden=true;normal.hidden=false;toggle.focus();};
  d.querySelector("[data-confirm-remove]").onclick=()=>{
   try{remove.run();d.close();update();}catch(err){$(errorId).textContent=err.message;}
  };
 }
 enhanceDateFields(d,localDay());
 d.showModal();
 addDialogClose(d,d.querySelector(".dialog-heading"));
 enhanceControls(d);
 if(ctaClass==="danger-button")d.querySelector("[data-dialog-cancel]").focus();
};
function setupSync(){
 if(!syncConfig||shortfallDemo)return;
 const area=$("sync-actions"), label=$("sync-status"), control=$("sync-control");
 const labels={
  local:"On this device", empty:"Online budget is empty", ready:"Ready to upload",
  synced:"Synced", saving:"Saving online…", offline:"Offline · saved on this device",
  conflict:"Sync needs review", error:"Sync paused"
 };
 let latest={state:"local",signedIn:false};
 sync=budgetSync({
  cloud:budgetCloud(syncConfig),
  currentBudget:()=>JSON.parse(JSON.stringify(state)),
  validateBudget:value=>restore(structuredClone(value)),
  replaceBudget:budget=>{
   const next=restore(budget);
   try{localStorage.setItem(key,JSON.stringify(next));}catch{return false;}
   state=next;selected=[];
   if(!state.months[month])month=phoneLayout.matches&&state.months[localDay().slice(0,7)]?localDay().slice(0,7):keys()[0];
   render();
   return true;
  },
  editing:()=>Boolean(document.querySelector("dialog[open], .inline-editor")),
  onStatus:result=>{
   latest=result;
   const message=result.detail||labels[result.state];
   if(label.textContent!==message)label.textContent=message;
   label.dataset.syncState=result.state;
   const text=!result.signedIn?"Sign in":result.state==="ready"?"Upload budget":
    result.state==="conflict"?"Review sync":"Sign out";
   if(control.textContent!==text)control.textContent=text;
   mobileExpenses.updateSync();
  }
 });
 area.hidden=false;
 control.hidden=false;
 control.onclick=()=>{
  if(!latest.signedIn){
   form("Sign in to sync",'<div class="fields">'+
    input("Email","email","","email",'required autocomplete="username"')+
    input("Password","password","","password",'required autocomplete="current-password"')+
    '</div>',()=>{},"Sign in");
   const dialog=$("dialog"), node=dialog.querySelector("form");
   node.onsubmit=async e=>{
    e.preventDefault();
    const data=new FormData(node), submit=node.querySelector('[type="submit"]');
    submit.disabled=true;
    try{
     await sync.signIn(data.get("email"),data.get("password"));
     node.elements.password.value="";
     dialog.close();
     await sync.reconcile();
    }catch{
     if(dialog.open)$("form-error").textContent="Sign-in failed. Check your details and try again.";
    }finally{submit.disabled=false;}
   };
   return;
  }
  if(latest.state==="ready"){
   form("Upload this budget",
    '<p>Save this device’s budget, including its months and card nicknames, to your private online account.</p>',
    ()=>{queueMicrotask(()=>void sync.reconcile("local"));return false;},"Upload budget");
   return;
  }
  if(latest.state==="conflict"){
   form("Review sync",'<p>This device and the online budget have different changes. Export this device’s copy before choosing which version to keep.</p>'+
    '<p><button type="button" class="tertiary" data-sync-export>Export this device’s copy</button></p>'+
    '<label>Keep<select name="keep" required><option value="">Choose a version</option>'+
    '<option value="cloud">Online budget</option><option value="local">This device’s budget</option></select></label>',
    data=>{queueMicrotask(()=>void sync.reconcile(data.get("keep")));return false;},"Keep selected version");
   $("dialog").querySelector("[data-sync-export]").onclick=downloadBudget;
   return;
  }
  control.disabled=true;
  void sync.signOut()
   .catch(error=>notify("Sign-out pending",error.message))
   .finally(()=>{control.disabled=false;});
 };
 addEventListener("online",()=>void sync.reconcile());
 addEventListener("offline",()=>void sync.reconcile());
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)void sync.reconcile();});
 setInterval(()=>{if(!document.hidden)void sync.reconcile();},20_000);
 void sync.reconcile();
}
function showReferenceRate(){
 const output=$("opening-reference-value");
 if(!output)return;
 const day=trmDay();
 const copReference=$("cop-expense-reference");
 if(copReference)copReference.textContent=referenceRate?"USD estimates at the reference rate. Provider fees are separate.":referenceRequest?"Loading USD estimates…":"USD estimates unavailable.";
 for(const fallback of document.querySelectorAll("[data-colombia-usd-unavailable]"))fallback.hidden=Boolean(referenceRate);
 for(const estimate of document.querySelectorAll("[data-cop-estimate]")){
  estimate.hidden=!referenceRate;
  if(!referenceRate)continue;
  estimate.firstElementChild.textContent="≈ "+cash(Number(estimate.dataset.copEstimate)/referenceRate.rate,"USD");
  const rateText=new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}).format(referenceRate.rate);
  estimate.querySelector(".entry-help").dataset.entryHelp="COP amount ÷ "+rateText+" COP/USD (TRM · "+paydayLabel(referenceRate.from)+"). Excludes fees.";
 }
 if(!referenceRate){
  output.textContent=referenceRequest?"Loading rate…":"Rate unavailable";
  return;
 }
 const number=new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}).format(referenceRate.rate);
 const current=referenceRate.from<=day&&referenceRate.through>=day;
 output.textContent=number+" COP per USD · "+(current?"Valid ":"Last available ")+
  paydayLabel(referenceRate.from)+(referenceRate.through===referenceRate.from?"":"–"+paydayLabel(referenceRate.through));
}
function refreshReferenceRate(){
 if(!month)return;
 const day=trmDay();
 if(!referenceRequest&&(day!==referenceDay||Date.now()-referenceChecked>=30*60*1000)){
  referenceDay=day;
  referenceChecked=Date.now();
  referenceRequest=getReferenceRate(day)
   .then(rate=>{referenceRate=rate;})
   .catch(()=>{})
   .finally(()=>{referenceRequest=null;showReferenceRate();});
 }
 showReferenceRate();
}
let renderedDay="";
function postingTrmDate(r){
 return r.actual!==null&&(r.kind==="transfer"||(r.kind==="expense"&&r.cc==="COP"))?r.actualDate:"";
}
function postingTrmLabel(r){
 const date=postingTrmDate(r);
 const snapshot=r.postingTrm;
 if(!date)return "TRM needs a posted date";
 if(snapshot?.date!==date)return "TRM not yet locked";
 const rate=new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}).format(snapshot.rate);
 const usd=r.kind==="expense"?" · ≈ "+cash(r.actual/snapshot.rate,"USD"):"";
 return "Locked TRM ("+date+") · "+rate+" COP/USD"+usd;
}
function refreshPostingTrm(){
 if(!month)return;
 const rows=Object.values(state.months).flatMap(period=>period.rows);
 const dates=new Set();
 const latest=trmDay();
 for(const r of rows){
  const date=postingTrmDate(r);
  const visibleMonth=date.startsWith(month+"-")||
   (r.kind==="transfer"&&(r.arrivalActual||r.arrival).startsWith(month+"-"));
  if(date&&visibleMonth&&date<=latest&&r.postingTrm?.date!==date)dates.add(date);
 }
 const apply=(date,rate)=>{
  let changed=false;
  for(const period of Object.values(state.months))for(const r of period.rows){
   if(postingTrmDate(r)!==date||r.postingTrm?.date===date)continue;
   r.postingTrm={date,rate};
   changed=true;
  }
  if(!changed)return;
  const records=new Map(Object.values(state.months).flatMap(period=>period.rows.map(r=>[r.id,r])));
  for(const label of document.querySelectorAll("[data-posting-trm]")){
   const r=records.get(label.dataset.postingTrm);
   if(r&&postingTrmDate(r)===date)label.textContent=postingTrmLabel(r);
  }
  if(save())void sync?.reconcile();
 };
 for(const date of dates){
  if(postingTrmRates.has(date)){apply(date,postingTrmRates.get(date));continue;}
  if(postingTrmRequests.has(date)||(postingTrmRetries.get(date)??0)>Date.now())continue;
  const request=getReferenceRate(date).then(snapshot=>{
   if(snapshot.from>date||snapshot.through<date)throw Error("TRM unavailable for posting date");
   postingTrmRates.set(date,snapshot.rate);
   postingTrmRetries.delete(date);
   apply(date,snapshot.rate);
  }).catch(()=>postingTrmRetries.set(date,Date.now()+5*60*1000))
   .finally(()=>postingTrmRequests.delete(date));
  postingTrmRequests.set(date,request);
 }
}
const fundingWarning=message=>'<span class="funding-needed"><span aria-hidden="true">!</span> '+esc(message)+'</span>';
const copCoverageBadge=(projected,label)=>'<span class="entry-status '+(projected?"is-projected-coverage":"is-covered")+'">'+esc(label)+'</span>';
function updateRemittanceCoverage(period, savedPlan, provisional){
 const start=month+"-01";
 const end=month+"-"+new Date(+month.slice(0,4),+month.slice(5),0).getDate();
 const today=localDay();
 const from=today<start?start:today>end?end:today;
 const fromBudget=copCoverageWithoutNewFunds(period,from,end);
 const override=savedPlan?.available;
 const coveredPlan=override!=null&&override!==""&&Number.isFinite(Number(override))&&Number(override)>=0&&
  savedPlan.from>=start&&savedPlan.from<=savedPlan.through&&savedPlan.through<=end?
  copProjection(period,{start:savedPlan.from,end:savedPlan.through,availableOverride:Number(override),
   includeTransfers:false,includeIncome:false}):null;
 const planCovered=coveredPlan?.target===0&&!coveredPlan.incomplete;
 const label=fromBudget?(provisional?"COP projected to cover bills":"COP already covered"):
  planCovered?(savedPlan.from===start&&savedPlan.through===end?"COP covered in saved plan":"COP covered for plan dates"):"";
 for(const cue of document.querySelectorAll("[data-cop-coverage]")){
  cue.hidden=!label;
  const projected=provisional||!fromBudget;
  cue.innerHTML=copCoverageBadge(projected,projected?"Projected COP coverage":"Covered · available COP");
 }
}
const headingPairsObserver=new ResizeObserver(entries=>{
 for(const {target:pair} of entries){
  const heading=pair.firstElementChild.getBoundingClientRect();
  const label=pair.querySelector('.heading-meta-label:not(a)').getBoundingClientRect();
  pair.toggleAttribute("data-heading-inline",heading.height>0&&label.height>0&&label.top<heading.bottom&&label.bottom>heading.top);
 }
});
const mobileExpenses=createMobileExpenses({
 items:()=>mobileExpenseItems(state,month),period:()=>month,periods:keys,today:localDay,closed:()=>Boolean(state.months[month]?.closed),
 onMonth:period=>{month=period;render();},onAdd:cc=>mobileEntry('add',null,month,cc),
 onClear:(entryId,sourceMonth)=>mobileEntry('clear',entryId,sourceMonth),onEdit:(entryId,sourceMonth)=>mobileEntry('edit',entryId,sourceMonth),
 onFull:()=>{mobileFullBudget=true;render();window.scrollTo(0,0);},onSync:()=>$("sync-control").click(),onExport:downloadBudget
});
phoneLayout.addEventListener('change',()=>render());
$("mobile-return").onclick=()=>{mobileFullBudget=false;render();window.scrollTo(0,0);};
const debtTracker=createDebtTracker({budget:()=>state,form,notify,today:localDay,dismissTooltip:dismissActionTooltip,activity:name=>{entryQuery=name;tableFilters=emptyFilters();tableSort="date-asc";tab="Entries";render();$("entry-search")?.focus();}});
function render(){
 const mobileActive=Boolean(month)&&phoneLayout.matches&&!mobileFullBudget;
 document.body.toggleAttribute("data-mobile-expenses",mobileActive);
 $("mobile-workspace").hidden=!mobileActive;
 $("mobile-return").hidden=!(month&&phoneLayout.matches&&mobileFullBudget);
 dismissActionTooltip();
 cancelIncomeExit();
 headingPairsObserver.disconnect();
 stickyHeadersObserver.disconnect();
 renderedDay=localDay();
 if(searchedMonth!==month){
  if(searchedMonth){tableFilters.from="";tableFilters.through="";tableFilters.undated=false;}
  searchedMonth=month;
 }
 closeEntryHelp();
 toolbarObserver.disconnect();
 incomeActionsObserver.disconnect();
 const all=keys(), latest=all.at(-1);
 $("backup-actions").hidden=shortfallDemo;
 $("export").hidden=!latest;
 $("months").classList.toggle("month-toolbar",Boolean(latest));
 $("months").innerHTML=monthSwitcher(all);
 $("budget-period-bar").hidden=!month;
 $("month-plan-actions").replaceChildren(...document.querySelectorAll("#months > .month-tools"));
 $("opening-balances").hidden=!latest;
 if(!month){$("view").innerHTML='<h1>Monthly household budget</h1><p class="muted">Plan spending, check upcoming cash, and carry confirmed balances forward.</p><section><h2>Start here</h2><p>Sign in to open your synced budget, restore a backup, or start a new budget.</p><div class="actions">'+(hasOptionC()?button("Copy budget from Option C","copy-option-c","primary")+button("Import backup","import"):button("Import budget backup","import","primary"))+button("Try sample budget","sample")+button("Start a blank budget","new")+'</div></section>';return;}
 const m=state.months[month], allReports=report(state), summary=allReports[month], first=month===all[0];
 const previous=all[all.indexOf(month)-1];
 const confirmed=previous&&state.months[previous].closed;
 const openingStatus=first?"":confirmed?"Confirmed":"Provisional";
 const monthHelp=first?(m.closed?"These are the balances at the start of the first saved month.":"Use Month actions to edit the first month’s opening balances."):
  confirmed?"Opening balances come from the confirmed close of "+monthName(previous)+".":"Opening balances use "+monthName(previous)+"’s projection until that month closes.";
 const openingAmounts=currencies.map(c=>{
  const amount=summary[c].opening;
  return '<div class="opening-currency"><dt>'+countryFlag(c)+' '+c+'</dt><dd class="opening-amount'+(amount===null?' muted':'')+'">'+
   (amount===null?"Unknown":cash(amount,c).replace(" "+c,""))+'</dd></div>';
 }).join("");
 const tabs=["Overview","Entries","Credit & debt","Category budgets","Income scenarios"].map(t=>'<button data-tab="'+t+'" '+(tab===t?'aria-current="page"':"")+'>'+viewIcon(t)+'<span>'+t+'</span></button>').join("");
 $("opening-balances").innerHTML='<div class="opening-summary" role="group" aria-labelledby="opening-title"><div class="opening-heading heading-meta"><span class="opening-label"><span class="month-state" id="opening-title">Opening balances</span>'+entryHelp("Opening balances",monthHelp)+'</span>'+
 (openingStatus||m.closed?'<span class="opening-state-labels heading-meta-label">'+(openingStatus?'<span class="opening-status">'+openingStatus+'</span>':"")+
  (m.closed?'<span class="month-state">Month closed</span>':"")+'</span>':"")+'</div><dl class="opening-values">'+openingAmounts+'</dl><div class="opening-reference"><a href="'+trmSource+'" target="_blank" rel="noopener noreferrer">Reference rate (TRM)</a><span id="opening-reference-value"></span></div></div>';
 if(mobileActive){
  $("view").replaceChildren();mobileExpenses.mount($("mobile-workspace"));return;
 }
 $("view").innerHTML= (typeof m.closingNote==="string"&&(m.closed||m.closingNote.includes("Reopened for an entry correction"))?'<p class="muted">Closing note: '+esc(m.closingNote)+'</p>':"")+sidebarMarkup(tabs)+'<div class="view-content">'+
 ({Overview:()=>overview(m,summary),Entries:()=>entries(m,allReports),"Credit & debt":()=>debtTracker.markup(),"Category budgets":()=>categories(m,allReports),"Income scenarios":()=>scenarios(m,summary)})[tab]()+'</div>';
 if(tab==="Credit & debt")debtTracker.mount();
 refreshReferenceRate();
 refreshPostingTrm();
 const planner=$("remittance-planner");
 if(planner){
  const provisional=Boolean(previous&&!confirmed);
  updateRemittanceCoverage(summary.COP,m.remittancePlan,provisional);
  const estimateUsd=amount=>{
   const rate=referenceRate?.rate??m.fx;
   return amount===0?0:amount!==null&&rate>0?Math.round(amount/rate*100)/100:null;
  };
  const [expenseSubtotal,missingExpenses]=copExpenseSubtotal(summary.COP,false);
  const candidates=m.rows.filter(r=>r.kind==="transfer"&&!r.skipped&&!isUnscheduledTransfer(r));
  const linked=m.rows.find(r=>r.id===m.remittancePlan?.transferId);
  mountPlanner(planner,withoutTransferDrafts(summary.COP,m.rows),month,{
  today:localDay(),
  coveredLabel:"Confirm covered in Colombia",
  fundingChoice:true,
  savedPlan:m.remittancePlan,
  expenseSubtotal:missingExpenses?0:expenseSubtotal,
  transferFor:transferId=>linked??
   candidates.find(r=>r.id===transferId)??(candidates.length===1?candidates[0]:undefined),
  estimateUsd,
  rememberPlan:(plan,decision)=>{
   if(decision){
    const {id:transferId,amount,usd,full,due,arrival,localFunding,localFunds,localConfirmed,localDate,replaceFunding}=decision;
    const target=m.rows.find(r=>r.id===transferId&&(canSkipRemittance(r)||replaceFunding))??
     row(month,{kind:"transfer",name:"Transfer to Colombia"});
    if(!m.rows.includes(target))m.rows.push(target);
    plan.transferId=target.id;
    plan.full=full;
    plan.fullUsd=estimateUsd(full);
    plan.amount=amount;
    if(replaceFunding){validatePostingChange(state.months,target,{...target,actual:null,actualDate:"",receivedActual:null,arrivalActual:"",feeActual:null},localDay());Object.assign(target,{actual:null,actualDate:"",receivedActual:null,arrivalActual:"",feeActual:null});}
    delete target.skipped;
    if(localFunding){
     if(!Number.isFinite(localFunds)||localFunds<0)throw Error("Enter the other Colombia funds available.");
     Object.assign(target,{name:"Covered in Colombia",localCoverage:true,plan:0,actual:null,actualDate:"",fee:0,feeActual:null,received:localFunds,receivedActual:localConfirmed?localFunds:null,due:localDate,arrival:localDate,arrivalActual:localConfirmed?localDate:"",provider:""});
     delete target.excludedFromForecast;
    }else if(amount===0){
     delete target.localCoverage;
     target.excludedFromForecast=true;
     target.due ||= due;
    }else{
     delete target.localCoverage;
     delete target.excludedFromForecast;
     if(target.name==="Covered in Colombia")target.name="Transfer to Colombia";
     Object.assign(target,{plan:usd,received:amount,due,arrival,provider:""});
    }
    m.remittancePlan=plan;
    update();
    [...document.querySelectorAll("[data-plan-remittance]")].find(control=>control.dataset.planRemittance===target.id)?.focus({preventScroll:true});
    return;
   }
   if(m.remittancePlan?.transferId){
    const {transferId,full,fullUsd,amount}=m.remittancePlan;
    Object.assign(plan,{transferId,full,fullUsd,amount});
   }
   m.remittancePlan=plan;
   updateRemittanceCoverage(summary.COP,plan,provisional);
   if(save())void sync?.reconcile();
  },
  recordTransfer:()=>entry({note:""},"transfer"),
  makeDraft:(draft,concerns,transferId)=>{
   const existing=m.rows.find(r=>r.id===transferId&&canSkipRemittance(r));
   entry({...existing,...draft,excludedFromForecast:undefined,note:concerns.join(" · ")},"transfer",true);
  }
  });
  planner.querySelector("[data-open-planner]").classList.add("tertiary","ledger-quiet");
  const plannerDialog=planner.querySelector(".planner-dialog");
  addDialogClose(plannerDialog,plannerDialog.querySelector(".planner-dialog-heading"));
  enhanceDateFields(plannerDialog,localDay());
  const plannerActions=plannerDialog.querySelector(".planner-dialog-actions");
  const fullTransfer=plannerActions.querySelector("[data-plan-full]");
  fullTransfer.classList.add("tertiary");
  plannerDialog.querySelector(".planner-estimate").after(fullTransfer);
  const transferTools=document.createElement("div");
  transferTools.className="planner-transfer-tools";
  transferTools.setAttribute("role","group");
  transferTools.setAttribute("aria-label","Transfer options");
  transferTools.append(plannerActions.querySelector("[data-show-quotes]"),plannerDialog.querySelector("[data-record-transfer]"));
  plannerActions.before(transferTools);
  plannerActions.append(plannerActions.querySelector("[data-use-plan]"));
 }
 mountViewSidebar();
 enhanceControls();
 const toolbar=$("expenses-toolbar");
 if(toolbar){
  toolbar.parentElement.style.setProperty("--expenses-toolbar-height",toolbar.offsetHeight+"px");
  toolbarObserver.observe(toolbar);
  mountEntrySearch(toolbar);
  positionIncomePanel();
  incomeActionsObserver.observe($("household-income-panel"));
  mountStickyTableHeaders();
 }
 for(const pair of document.querySelectorAll(".heading-meta:has(> .heading-meta-label:not(a))")){
  headingPairsObserver.observe(pair);
 }
}
const stickyHeadersObserver=new ResizeObserver(entries=>{
 for(const {target} of entries){
  if(target instanceof HTMLTableElement)syncStickyHeader(target);
  else measureEntryHeading(target);
 }
 refreshStickyHeaders();
});
function measureEntryHeading(heading){
 const height=heading.getBoundingClientRect().height+"px";
 if(heading.parentElement.style.getPropertyValue('--group-heading-height')!==height)heading.parentElement.style.setProperty("--group-heading-height",height);
}
let stickyHeaderFrame;
function refreshStickyHeaders(){
 if(stickyHeaderFrame)return;
 stickyHeaderFrame=requestAnimationFrame(()=>{
  stickyHeaderFrame=null;
  const writes=[];
  for(const surface of document.querySelectorAll("#expenses-toolbar,.entry-group-heading")){
   const rect=surface.getBoundingClientRect();
   const top=parseFloat(getComputedStyle(surface).top);
   const stuck=Number.isFinite(top)&&rect.top<=top+.5&&surface.parentElement.getBoundingClientRect().top<rect.top-.5;
   if(surface.hasAttribute("data-surface-stuck")!==stuck)writes.push(()=>surface.toggleAttribute("data-surface-stuck",stuck));
  }
  const incomePanel=$("household-income-panel"),periodBar=$("budget-period-bar");
  if(incomePanel&&!incomePanel.hidden&&periodBar&&wideIncomeLayout.matches){
   const gap=Math.max(0,incomePanel.getBoundingClientRect().top-periodBar.getBoundingClientRect().bottom);
   for(const element of [incomePanel,incomePanel.closest('.entries-layout')])if(element.style.getPropertyValue('--income-band-gap')!==gap+'px')writes.push(()=>element.style.setProperty('--income-band-gap',gap+'px'));
  }
  for(const frame of document.querySelectorAll(".sticky-table-frame")){
   const [sticky,scroller]=frame.children;
   for(const cell of [sticky.querySelector('.sticky-table-cell'),scroller.querySelector('thead th')])if(cell){
    const rect=cell.getBoundingClientRect();
    for(const [name,value] of [['--header-paint-x',(-rect.left)+'px'],['--header-paint-y',(-rect.top)+'px']])if(cell.style.getPropertyValue(name)!==value)writes.push(()=>cell.style.setProperty(name,value));
   }
   const stuck=sticky.getBoundingClientRect().top>scroller.getBoundingClientRect().top+.5;
   if(sticky.hasAttribute('data-stuck')!==stuck)writes.push(()=>sticky.toggleAttribute('data-stuck',stuck));
  }
  // All measurements precede mutations, avoiding repeated forced layouts.
  writes.forEach(write=>write());
 });
}
window.addEventListener("scroll",refreshStickyHeaders,{passive:true});
function syncStickyHeader(table){
 const scroller=table.parentElement;
 const frame=scroller.parentElement;
 const sticky=frame.firstElementChild;
 const track=sticky.firstElementChild;
 const header=table.tHead;
 // Read geometry together, then update stable copies. Rebuilding all headers
 // on every grid-animation frame created mutation/tooltip work and focus churn.
 const height=header.getBoundingClientRect().height+"px";
 const cells=[...header.rows[0].cells].map(cell=>{
  const rect=cell.getBoundingClientRect(),style=getComputedStyle(cell);
  return {cell,width:rect.width,padding:style.padding,textAlign:style.textAlign,lineHeight:style.lineHeight,borderInlineEnd:style.borderInlineEnd};
 }).filter(cell=>cell.width>0);
 if(frame.style.getPropertyValue("--column-header-height")!==height)frame.style.setProperty("--column-header-height",height);
 if(track.children.length!==cells.length)track.replaceChildren(...cells.map(({cell})=>{
  const view=document.createElement('div');view.className='sticky-table-cell';
  view.append(...[...cell.childNodes].map(node=>node.cloneNode(true)));return view;
 }));
 cells.forEach((cell,index)=>{
  const view=track.children[index];
  for(const [key,value] of Object.entries({width:cell.width+'px',padding:cell.padding,textAlign:cell.textAlign,lineHeight:cell.lineHeight,borderInlineEnd:cell.borderInlineEnd}))if(view.style[key]!==value)view.style[key]=value;
  if(view.dataset.alignment!==cell.textAlign)view.dataset.alignment=cell.textAlign;
 });
}
function mountStickyTableHeaders(){
 for(const frame of document.querySelectorAll(".sticky-table-frame")){
  const scroller=frame.querySelector(".scroll");
  const table=scroller.querySelector("table");
  const track=frame.querySelector(".sticky-table-head > div");
  const align=()=>{track.style.setProperty("--table-offset",scroller.scrollLeft+"px");refreshStickyHeaders();};
  scroller.addEventListener("scroll",align,{passive:true});
  syncStickyHeader(table);
  align();
  stickyHeadersObserver.observe(table);
 }
 for(const heading of document.querySelectorAll(".entry-group-heading")){
  measureEntryHeading(heading);
  stickyHeadersObserver.observe(heading);
 }
 refreshStickyHeaders();
}
const wideIncomeLayout=matchMedia("(min-width: 981px)");
let incomeExpanded=location.hash.startsWith("#income-entry-"),incomeClosing=false;
function positionIncomePanel(){
 const panel=$("household-income-panel");
 const layout=$("cash-flow-timeline")?.closest(".entries-layout");
 if(!panel||!layout)return;
 const control=$("household-income-toggle");
 const destination=incomeExpanded?panel.querySelector('.income-panel-heading'):layout.querySelector('.expenses-toolbar-box > .split-head > .actions');
 const moved=control.parentElement;
 if(wideIncomeLayout.matches){if(layout.lastElementChild!==panel)layout.append(panel);}
 else {const toolbar=$("expenses-toolbar");if(toolbar.nextElementSibling!==panel)toolbar.after(panel);}
 layout.toggleAttribute("data-income-expanded",incomeExpanded);
 panel.removeAttribute("data-income-preview");
 panel.toggleAttribute("data-income-closing",incomeClosing);
 const label=incomeExpanded?"Collapse household income":"Show household income";
 if(destination&&moved!==destination)destination.append(control);
 control.setAttribute("aria-expanded",String(incomeExpanded));control.setAttribute("aria-label",label);control.dataset.actionTip=label;
 if(control.dataset.expanded!==String(incomeExpanded)){control.innerHTML=incomePanelIcon(incomeExpanded);control.dataset.expanded=String(incomeExpanded);}
 panel.hidden=!incomeExpanded&&!incomeClosing;
 syncIncomeActions(panel);
}
function cancelIncomeExit(){stopPanelMotion();incomeClosing=false;}
function closeIncomePanel(panel){
 if(!panel)return;
 incomeExpanded=false;incomeClosing=false;
 transitionSidebar('income',()=>{
  positionIncomePanel();
  $("household-income-toggle").focus({preventScroll:true});
 });
}
wideIncomeLayout.addEventListener("change",positionIncomePanel);
const collapsedIncome=new Set();
const densities=["Airy","Standard","Compact"];
let tableDensity="Airy";
try{const saved=localStorage.getItem("household-option-f-table-density");if(densities.includes(saved))tableDensity=saved;}catch{}
const incomeEntryAnchor=id=>"income-entry-"+encodeURIComponent(id);
function paydayJump(entry,content,count=1){
 const label=count===1?"Jump to "+entry.name+" · "+paydayLabel(entry.date):
  "Jump to "+count+" income entries on "+paydayLabel(entry.date);
 return '<a class="nav-shortcut payday-jump" data-payday-date="'+entry.date+'" href="#'+
  esc(incomeEntryAnchor(entry.id))+'" aria-label="'+esc(label+(entry.date===localDay()?', today':''))+'">'+content+'</a>';
}
function incomeCalendar(summary,heading="h3"){
 const today=localDay(), weeks=calendarWeeks(month);
 const paydays=currencies.flatMap(cc=>summary[cc].events.filter(e=>e.type==="income"&&(e.mode==="actual"||e.stays))
  .map(e=>({id:e.rowId,date:e.mode==="actual"?e.posted||e.due:e.due,name:e.name,amount:e.mode==="actual"?e.actual:e.plan})))
  .filter(e=>e.date?.startsWith(month)&&e.amount!==0).sort((a,b)=>a.date.localeCompare(b.date));
 const byDate=Object.groupBy(paydays,e=>e.date);
 const dateCells=weeks.map(week=>'<tr>'+week.map(date=>{
  if(!date)return "<td></td>";
  const payments=byDate[date];
  const current=date===today;
  const day='<time datetime="'+date+'">'+Number(date.slice(-2))+'</time>';
  return '<td'+(current?' aria-current="date"':'')+'>'+
   (payments?paydayJump(payments[0],day+'<span class="calendar-pay" aria-hidden="true"></span>',payments.length):day)+'</td>';
 }).join("")+'</tr>').join("");
 return '<div class="income-calendar"><div class="pay-calendar-heading heading-meta"><'+heading+'>Pay calendar</'+heading+'>'+
  (today.startsWith(month)?'<span class="pay-calendar-today heading-meta-label">Today <time datetime="'+today+'">'+paydayLabel(today)+'</time></span>':"")+'</div>'+
  '<table aria-label="'+monthName(month)+' pay calendar"><thead><tr>'+
  ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map(d=>
   '<th scope="col" aria-label="'+d+'">'+d.slice(0,3)+'</th>').join("")+
  '</tr></thead><tbody>'+dateCells+'</tbody></table>'+
  (paydays.length?'<ul class="calendar-paydays" aria-label="Scheduled and received income">'+paydays.map(e=>
   '<li>'+paydayJump(e,navigationIcon('calendar')+'<time datetime="'+e.date+'"'+(e.date===today?' aria-current="date" aria-label="Today, '+paydayLabel(e.date)+'"':'')+'>'+paydayLabel(e.date)+'</time><span>'+esc(e.name)+'</span>')+'</li>').join("")+'</ul>':
   '<p class="muted">No paydays scheduled this month.</p>')+'</div>';
}
const cashExplanations=new Map();
const reviewLink=(currency,id,label)=>'<a href="#expenses-'+currency.toLowerCase()+'" data-overview-entry data-overview-row="'+esc(id)+'">'+esc(label)+'</a>';
const movementLabel=movement=>(movement.fee?"Transfer fee · ":"")+movement.name;
function cashExplanationMarkup(explanation){
 const {currency,movement,point,index,points,before,opening,incomplete}=explanation;
 const amount=value=>value===null?"Unknown":cash(value,currency);
 const note="Uses the same dated movements as Cash left. Expected deposits count after expected outflows on the same day. Credit-funded purchases affect cash when a cash portion or card repayment is due.";
 return '<p>'+fundingWarning((movement.actual?"Cash shortfall":"Projected shortfall")+' · '+cash(-point.value,currency))+'</p>'+
  '<p>'+amount(before)+' before '+esc(movementLabel(movement))+' − '+cash(-movement.delta,currency)+' from cash = <strong>'+cash(point.value,currency)+'</strong>.</p>'+
  '<p class="muted">'+note+'</p>'+
  (incomplete?'<p>'+fundingWarning("Some entries have missing dates or amounts. This explanation covers the known dated ledger through this transaction.")+'</p>':"")+
  table(["Movement","Cash change","Cash left"],
   '<tr><th scope="row">Opening balance</th><td>—</td><td>'+amount(opening)+'</td></tr>'+
   points.slice(0,index+1).map(([event,balance])=>'<tr'+(event===movement?' class="explanation-cause"':"")+'><th scope="row">'+
    reviewLink(currency,event.rowId,movementLabel(event))+'<small>'+paydayLabel(event.date)+' · '+(event.actual?"Cleared":"Expected")+
    (event.delta===0?" · No cash change":"")+'</small></th><td>'+amount(event.delta)+'</td><td>'+amount(balance.value)+'</td></tr>').join(""),
   "review-calculation","Cash left calculation through "+movementLabel(movement));
}
document.addEventListener("toggle",event=>{
 const details=event.target;
 if(!details.matches?.("details[data-cash-explanation]")||!details.open)return;
 const body=details.querySelector("[data-explanation-body]");
 const explanation=cashExplanations.get(details.dataset.cashExplanation);
 if(explanation&&!body.childElementCount)body.innerHTML=cashExplanationMarkup(explanation);
},true);
function overview(m,summary){
 cashExplanations.clear();
 const available=(value,c)=>value===null?"Unknown":cash(value,c);
 const forecasts=Object.fromEntries(currencies.map(c=>[c,entryForecast(summary[c],c)]));
 const balanceDate=[localDay(),month+"-"+new Date(+month.slice(0,4),+month.slice(5),0).getDate()].sort()[0];
 const cards=currencies.map(c=>{
  const figures=summary[c], incomplete=figures.unknown||figures.unscheduled;
  return '<article class="card overview-currency"><div class="split-head"><h3>'+countryHeading(c)+'</h3>'+
   '<a class="nav-shortcut" href="#expenses-'+c.toLowerCase()+'" data-overview-entry>'+navigationIcon('timeline')+c+' entries</a></div>'+
   '<dl class="overview-balances">'+
    '<div><dt>Cleared balance'+(!m.closed&&balanceDate.startsWith(month)?' <small>as of '+paydayLabel(balanceDate)+'</small>':"")+'</dt><dd class="'+(figures.cleared===null?"muted":"")+'">'+available(figures.cleared,c)+'</dd></div>'+
    '<div><dt>'+(m.closed?"Confirmed closing":"Projected closing")+'</dt><dd class="'+(figures.ending===null?"muted":!m.closed&&figures.ending<0?"forecast-negative":"")+'">'+available(figures.ending,c)+'</dd></div>'+
   '</dl>'+
   (!m.closed&&incomplete?'<p class="overview-note">Some amounts or dates are missing. Review entries before relying on the projection.</p>':"")+
   '</article>';
 }).join("");
 const pendingBills=currencies.flatMap(c=>summary[c].events
  .filter(event=>event.type==="expense"&&!event.fee&&event.mode==="plan"&&event.stays&&event.due)
  .map(event=>({...event,c})))
  .sort((a,b)=>a.due.localeCompare(b.due));
 const nextBills=pendingBills.slice(0,4).map(event=>
  '<li><div>'+reviewLink(event.c,event.rowId,event.name)+'<small>'+
  (event.due<localDay()?"Past due · ":event.due===localDay()?"Due today · ":"Due · ")+paydayLabel(event.due)+'</small></div><span>'+available(event.plan,event.c)+'</span></li>').join("");
 const shortfalls=currencies.flatMap(currency=>cashShortfalls(summary[currency],currency,forecasts[currency]))
  .sort((a,b)=>a.movement.date.localeCompare(b.movement.date)||a.currency.localeCompare(b.currency)||a.index-b.index);
 const shortfallRows=shortfalls.map(explanation=>{
  const {currency,movement,point,index}=explanation;
  const key=currency+":"+index;
  cashExplanations.set(key,explanation);
  return '<div class="review-shortfall"><p>'+fundingWarning('Short '+cash(-point.value,currency))+' <span class="muted">'+paydayLabel(movement.date)+'</span></p>'+
   reviewLink(currency,movement.rowId,movementLabel(movement))+
   '<details class="cash-explanation" data-cash-explanation="'+key+'"><summary aria-label="'+esc('Explain cash left for '+movementLabel(movement)+' on '+paydayLabel(movement.date)+' · '+currency)+'">Explain cash left</summary><div data-explanation-body></div></details></div>';
 });
 const openingShortfalls=currencies.filter(currency=>summary[currency].opening!==null&&summary[currency].opening<0)
  .map(currency=>'<div class="review-shortfall"><p>'+fundingWarning('Opening shortfall · '+cash(-summary[currency].opening,currency))+'</p><p class="muted">This month begins below zero before any dated activity. Review the starting balance or the previous month’s close.</p>'+reviewLink(currency,"","Review "+currency+" entries")+'</div>').join("");
 const shortfallList=openingShortfalls+shortfallRows.slice(0,3).join("")+(shortfallRows.length>3?
  '<details class="more-shortfalls"><summary>Show '+(shortfallRows.length-3)+' more shortfalls</summary><div>'+shortfallRows.slice(3).join("")+'</div></details>':"");
 const incompleteForecast=currencies.some(c=>summary[c].opening===null||forecasts[c].incomplete);
 const cop=copProjection(withoutTransferDrafts(summary.COP,m.rows),{
  start:month+"-01",end:month+"-"+new Date(+month.slice(0,4),+month.slice(5),0).getDate(),includeIncome:false,includeTransfers:false
 });
 const earlierMonth=keys()[keys().indexOf(month)-1];
 const provisionalCOP=Boolean(earlierMonth&&!state.months[earlierMonth].closed);
 const expectedCOP=copProjection(withoutTransferDrafts(summary.COP,m.rows),{
  start:month+"-01",end:month+"-"+new Date(+month.slice(0,4),+month.slice(5),0).getDate()
 });
 const copStatus=cop.target===null||cop.incomplete?fundingWarning("Coverage needs review"):
  cop.target===0?copCoverageBadge(provisionalCOP,provisionalCOP?"Projected COP coverage":"Covered · available COP"):
  expectedCOP.target===0&&!expectedCOP.incomplete?copCoverageBadge(true,"Projected COP coverage"):
  fundingWarning(cash(cop.target,"COP")+" funding gap");
 const review='<section class="overview-section needs-review" aria-labelledby="needs-review-heading"><h2 id="needs-review-heading">Needs review</h2>'+
  (m.closed?'<p class="muted">This month is closed.</p>':'<div class="review-grid">'+
  '<article class="review-card"><h3>Bills due</h3>'+(nextBills?'<ul class="overview-bills">'+nextBills+'</ul>':'<p class="muted">No dated unpaid bills this month.</p>')+
  (pendingBills.length>4?'<a class="nav-shortcut" href="#cash-flow-timeline" data-overview-entry>'+navigationIcon('timeline')+'View all entries</a>':"")+'</article>'+
  '<article class="review-card"><h3>Cash shortfalls</h3>'+(shortfallList||'<p class="muted">'+(incompleteForecast?"Add missing balances, dates or amounts to check coverage.":"No shortfalls in this month’s projection.")+'</p>')+
  (shortfallRows.length&&incompleteForecast?'<p class="muted">Some movements are missing a date or amount.</p>':"")+'</article>'+
  '<article class="review-card"><h3>COP coverage</h3><p>'+copStatus+'</p>'+
  '<p class="muted">Available coverage uses opening COP and posted activity. Projected coverage depends on expected funds or an unconfirmed opening balance.</p>'+
  '<button type="button" class="tertiary ledger-quiet" data-review-plan>Review plan</button></article></div>')+'</section>';
 const spending=currencies.map(c=>{
  const figures=summary[c];
  const remaining=type=>figures.events.filter(event=>event.mode==="plan"&&event.stays&&event.type===type)
   .reduce((total,event)=>total+(event.plan??0),0);
  const postedIncome=figures.actualIncome, postedExpenses=figures.actualExpense;
  const projectedIncome=postedIncome+remaining("income"), projectedExpenses=postedExpenses+remaining("expense");
  const missing=figures.events.some(event=>event.mode==="plan"&&event.stays&&event.plan===null&&
   (event.type==="income"||event.type==="expense"));
  return {c,postedIncome,postedExpenses,projectedNet:missing?null:projectedIncome-projectedExpenses};
 });
 const totals=spending.map(values=>{
  const {c,postedIncome,postedExpenses,projectedNet}=values;
  return '<tr><th scope="row">'+c+'</th><td>'+cash(postedIncome,c)+'</td><td>'+cash(postedExpenses,c)+
   '</td><td>'+available(m.closed?postedIncome-postedExpenses:projectedNet,c)+'</td></tr>';
 }).join("");
 const rate=m.fx>0?m.fx:null;
 const net=summary.USD.actualIncome-summary.USD.actualExpense+(rate?(summary.COP.actualIncome-summary.COP.actualExpense)/rate:0);
 const timeline=currencies.map(c=>{
  const days=summary[c].timeline;
  const rows=days.map(day=>{
   const items=m.closed?day.items.filter(item=>item.actual):day.items;
   if(!items.length)return "";
   return '<tr><th scope="row">'+paydayLabel(day.date)+'</th><td>'+
    items.map(item=>'<span>'+esc(item.name)+' · '+cash(item.delta,c)+(item.actual?" · Cleared":" · Upcoming")+'</span>').join("")+
    '</td><td>'+available(m.closed?items.at(-1).clearedAfter:day.balance,c)+'</td></tr>';
  }).join("");
  return '<details class="overview-timeline"><summary>'+c+' cash timeline</summary>'+
   (rows?table(["Date","Movement",m.closed?"Cleared end of day":"Projected end of day"],rows,"overview-timeline-table",c+" daily cash timeline"):'<p class="muted">No dated movements this month.</p>')+'</details>';
 }).join("");
 return '<div class="overview-layout"><div class="overview-page-heading"><h2>Overview</h2><p class="muted">Balances, upcoming bills and funding needs for '+monthName(month)+'.</p></div><section class="overview-section overview-balance-section" aria-labelledby="overview-balances-heading"><h2 id="overview-balances-heading">Cash by currency</h2><div class="cards overview-cards">'+cards+'</div></section>'+review+
  '<section class="overview-section overview-calendar-section">'+incomeCalendar(summary,"h2")+'</section>'+
  '<section class="overview-section overview-activity-section"><div class="split-head"><h2>Monthly activity</h2><a class="nav-shortcut" href="#expenses-remittances" data-overview-entry>'+navigationIcon('transfer')+'Open remittances</a></div>'+
  '<p class="overview-note">Expenses include transfer fees. Money moved between USD and COP is shown in Remittances.</p>'+
  table(["Currency","Cleared income","Cleared expenses",m.closed?"Cleared net":"Projected net"],totals,"overview-activity-table","Monthly activity by currency")+
  '<details class="overview-timeline"><summary>Combined USD equivalent</summary><p>'+ (rate?cash(net,"USD")+" · Cleared net at "+esc(rate)+" COP per USD":"Set a planning rate to calculate the combined cleared net.")+
  '</p>'+(!m.closed?button(rate?"Edit planning rate":"Set planning rate","fx","tertiary contextual-outline"):"")+'</details></section>'+
  '<section class="overview-section overview-daily-section"><h2>Cash timeline</h2>'+timeline+'</section></div>';
}
const entryHelp=(label,description)=>'<button type="button" class="entry-help" aria-label="'+esc("About "+label)+
 '"'+(label==="Type"?' data-entry-help-kind="types"':'')+' data-entry-help="'+esc(description)+'"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 7.2v3.7" stroke-linecap="round"/><circle cx="8" cy="5.3" r=".65" fill="currentColor" stroke="none"/></svg></button>';
const entryColumns=[
 ["Item","The name of the entry. Select an editable cell to change its value."],
 ["Type","The icon identifies income, an expense, or a remittance."],
 ["Schedule","Due or posted date and repeat frequency. Changing the date applies to this occurrence. Changing the frequency updates future occurrences. Not set means the repeat frequency is saved, but future entries will not be created until you set up the schedule."],
 ["Amount","Edit the amount when you receive the bill. A posted entry shows the confirmed amount."],
 ["Status","Mark an entry as cleared once it posts."],
 ["Cash left","Cash left runs through cleared and pending items in date order. When the cleared-only balance differs, it appears beneath the projection. Same-day expected deposits count after bills."],
 ["Coverage","Shows the payment method and whether expected cash covers the bill. Use Edit payment to choose or correct cash or a card in an open month."],
 ["Notes","Add a note for this occurrence. Formatting and notes sync with your budget."],
 ["Actions","Edit the entry or open the confirmation to remove it."]
];
const timelineColumns=group=>entryColumns.filter(([label])=>group!=="remittances"||label!=="Coverage");
const filterIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8Z"/></svg>';
function mountEntrySearch(toolbar){
 const input=$("entry-search"), clear=$("clear-entry-search"), feedback=$("entry-search-results"), filtersButton=$("entry-filters"), sortControl=$("entry-sort");
 const panel=toolbar.parentElement;
 const groups=[...panel.querySelectorAll(".entry-group[data-entry-group]")];
 const rows=[...panel.querySelectorAll(".timeline-row[data-view-key]")];
 const metadata=new Map(rows.map(row=>{
  const view=tableMetadata.get(row.dataset.viewKey);
  if(!view)throw Error("Missing table view metadata");
  const labels=[...row.querySelectorAll('[data-field="status"] .entry-status')].map(pill=>pill.textContent.trim());
  view.search+=" "+[...(view.payments??[view.payment]),...labels,row.dataset.searchText].join(" ");
  if(labels.length)view.statuses=[...new Set(labels.map(label=>label==="Cleared"?"Cleared":label==="Past due"?"Past due":"Pending"))];
  if(row.querySelector('.is-projected-coverage'))view.attention=[...view.attention,"Projected COP coverage"];
  return [row,view];
 }));
 let announcementTimer;
 const chips=()=>{
  const values=Object.entries(tableFilters).flatMap(([field,value])=>Array.isArray(value)?value.map(label=>[field,label,label]):value&&value!=="all"?[[field,String(value),field==="scope"?({usd:"USD",cop:"COP",remittances:"Remittances"}[value]):field==="from"?"From "+value:field==="through"?"Through "+value:"No date"]]:[]);
  $("active-entry-filters").innerHTML=values.map(([field,value,label])=>'<button class="filter-chip" type="button" data-remove-entry-filter="'+field+':'+encodeURIComponent(value)+'" aria-label="Remove filter: '+esc(label)+'">'+esc(label)+icon('close',16)+'</button>').join("")+
   (values.length?'<button type="button" class="tertiary ledger-quiet" data-clear-filters>Clear filters</button>':"");
  filtersButton.innerHTML=filterIcon+"Filters"+(values.length?" ("+values.length+")":"");
 };
 const apply=()=>{
  entryQuery=input.value;
  const active=Boolean(entryQuery.trim()||filterCount(tableFilters));
  let matched=0;
  for(const group of groups){
   group.hidden=tableFilters.scope!=="all"&&group.dataset.entryGroup!==tableFilters.scope;
   const groupRows=rows.filter(row=>row.closest('.entry-group')===group);
   const views=groupRows.map(row=>metadata.get(row));
   const result=tableView(views,{query:entryQuery,filters:tableFilters,sort:tableSort});
   const visible=new Set(result.rows);
   for(const row of groupRows)row.hidden=!visible.has(metadata.get(row));
   matched+=result.rows.length;
   const tbody=group.querySelector('.entries-table tbody');
   if(tbody){
    const rowByView=new Map(groupRows.map(row=>[metadata.get(row),row]));
    const ordered=result.rows.map(view=>rowByView.get(view));
    tbody.append(...ordered,...groupRows.filter(row=>row.hidden));
    let lastDate;
    for(const row of ordered){row.toggleAttribute('data-agenda-start',lastDate!==row.dataset.agendaDate);lastDate=row.dataset.agendaDate;}
    const divider=group.querySelector('[data-today-divider]');
    if(divider){
     const todayRow=ordered.find(row=>row.hasAttribute('data-today'));
     const anchor='today-'+group.dataset.entryGroup;
     const previous=$(anchor);if(previous)previous.removeAttribute('id');
     divider.hidden=active||tableSort!=="date-asc"||Boolean(todayRow);
     const firstUpcoming=ordered.find(row=>metadata.get(row).date>=localDay());
     tbody.insertBefore(divider,firstUpcoming??null);
     (todayRow??divider).id=anchor;
    }
    // Stripe displayed entries, not DOM positions: dividers and hidden results do not consume a stripe.
    [...tbody.querySelectorAll(':scope > .timeline-row')].filter(row=>!row.hidden)
     .forEach((row,index)=>{row.dataset.stripe=index%2?'tinted':'plain';});
   }
   const empty=group.querySelector('[data-table-empty]');
   const frame=group.querySelector('.sticky-table-frame');
   if(frame)frame.hidden=!result.rows.length;
   empty.hidden=Boolean(result.rows.length);
   const sectionName={usd:'USD',cop:'COP',remittances:'remittance'}[group.dataset.entryGroup];
   const message=result.empty==='empty'?'No '+sectionName+' transactions yet.':result.empty==='search-and-filters'?'No transactions match your search and filters.':result.empty==='search'?'No transactions match “'+entryQuery.trim()+'”.':'No transactions match these filters.';
   empty.innerHTML='<strong>'+esc(message)+'</strong><p class="muted">'+(result.empty==='empty'?'Add an entry to start this section.':'Try a broader search or remove a filter. Your saved transactions are unchanged.')+'</p><div class="actions">'+
    (result.empty==='empty'?(group.dataset.entryGroup==='remittances'?'<button type="button" class="secondary" data-plan-remittance>Plan remittance</button>':button('Add expense','add:expense','secondary')+button('Add income','add:income','tertiary ledger-quiet')):
     (entryQuery.trim()?'<button type="button" class="tertiary ledger-quiet" data-clear-search>Clear search</button>':'')+
     (filterCount(tableFilters)?'<button type="button" class="tertiary ledger-quiet" data-clear-filters>Clear filters</button>':'')+
     (entryQuery.trim()&&filterCount(tableFilters)?'<button type="button" class="tertiary ledger-quiet" data-reset-entry-view>Reset view</button>':''))+'</div>';
  }
  clear.hidden=!input.value;
  $("entry-sort-hint").hidden=tableSort==="date-asc";
  sortControl.value=tableSort;
  chips();
  try{sessionStorage.setItem(tableViewKey,JSON.stringify({query:entryQuery,filters:tableFilters,sort:tableSort,month}));}catch{}
  clearTimeout(announcementTimer);
  announcementTimer=setTimeout(()=>{feedback.textContent=matched+" of "+rows.length+" displayed rows shown. Balances and totals cover the full month.";},180);
  for(const table of panel.querySelectorAll('.entries-table'))if(!table.closest('.sticky-table-frame').hidden)syncStickyHeader(table);
 };
 const resetSearch=()=>{input.value="";apply();input.focus();};
 input.addEventListener('input',apply);
 input.addEventListener('keydown',event=>{if(event.key==='Escape'&&input.value){event.preventDefault();resetSearch();}});
 clear.addEventListener('click',resetSearch);
 sortControl.addEventListener('change',()=>{tableSort=sortControl.value;apply();});
 const filterFields={types:["Income","Expense","Remittance","Card repayment"],statuses:["Pending","Cleared","Past due"],payments:[...new Set([...metadata.values()].flatMap(row=>row.payments??[row.payment]))].sort(),attention:["Cash shortfall","Missing date","Missing amount","Projected COP coverage"]};
 const titles={types:'Type',statuses:'Status',payments:'Payment method',attention:'Needs attention'};
 filtersButton.onclick=()=>{
  const checkboxes=Object.entries(filterFields).map(([field,values])=>'<fieldset><legend>'+titles[field]+'</legend><div class="filter-options">'+values.map(value=>'<label><input type="checkbox" name="'+field+'" value="'+esc(value)+'"'+(tableFilters[field].includes(value)?' checked':'')+'>'+esc(value)+'</label>').join('')+'</div></fieldset>').join('');
  const end=month+'-'+new Date(+month.slice(0,4),+month.slice(5),0).getDate();
  form('Filter transactions','<div class="entry-filter-fields">'+'<label>Section<select name="scope">'+Object.entries({all:'All sections',usd:'USD',cop:'COP',remittances:'Remittances'}).map(([value,label])=>'<option value="'+value+'"'+(value===tableFilters.scope?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
   '<fieldset><legend>Transaction date</legend><div class="fields">'+inputField('From','from',tableFilters.from,'date','min="'+month+'-01" max="'+end+'"')+inputField('Through','through',tableFilters.through,'date','min="'+month+'-01" max="'+end+'"')+'</div><label class="filter-no-date"><input type="checkbox" name="undated"'+(tableFilters.undated?' checked':'')+'>No date'+(tableFilters.from||tableFilters.through?' (include alongside date range)':'')+'</label></fieldset>'+checkboxes+'</div><button type="button" class="tertiary ledger-quiet" data-reset-filter-form>Reset filters</button>',data=>{
    if(data.get('from')&&data.get('through')&&data.get('from')>data.get('through'))throw Error('The From date must be on or before the Through date.');
    tableFilters={scope:data.get('scope'),from:data.get('from'),through:data.get('through'),undated:data.has('undated'),...Object.fromEntries(Object.keys(filterFields).map(field=>[field,data.getAll(field)]))};
    apply();queueMicrotask(()=>filtersButton.focus());return false;
   },'Apply filters');
  const dialog=$('dialog');
  dialog.querySelector('.dialog-actions').prepend(dialog.querySelector('[data-reset-filter-form]'));
  dialog.querySelector('[data-reset-filter-form]').onclick=()=>{
   dialog.querySelectorAll('.entry-filter-fields input').forEach(field=>{if(field.type==='checkbox')field.checked=false;else{field.value='';field.dispatchEvent(new Event('change',{bubbles:true}));}});
   dialog.querySelector('[name="scope"]').value='all';
  };
 };
 toolbar.parentElement.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-clear-search'))resetSearch();
  if(button.hasAttribute('data-clear-filters')){tableFilters=emptyFilters();apply();filtersButton.focus();}
  if(button.hasAttribute('data-reset-sort')){tableSort='date-asc';apply();sortControl.focus();}
  if(button.hasAttribute('data-reset-entry-view')){tableFilters=emptyFilters();tableSort='date-asc';resetSearch();}
  if(button.dataset.removeEntryFilter){
   const [field,encoded]=button.dataset.removeEntryFilter.split(':');const value=decodeURIComponent(encoded);
   if(Array.isArray(tableFilters[field]))tableFilters[field]=tableFilters[field].filter(item=>item!==value);
   else tableFilters[field]=field==='scope'?'all':field==='undated'?false:'';
   apply();filtersButton.focus();
  }
 });
 apply();
}
const inputField=(...args)=>input(...args);
function timelineRow(cells,group,searchTerms,isToday,agenda,view){
 const key=String(++viewSequence);
 if(view)tableMetadata.set(key,{...view,group,amounts:[view.amount,...view.amounts],order:viewSequence});
 const agendaAttributes=agenda?' data-agenda-date="'+esc(agenda.date)+'" data-entry-row="'+esc(agenda.id)+'"'+(agenda.receipt?' data-cop-receipt':''):"";
 return '<tr class="timeline-row" role="row" tabindex="-1" data-view-key="'+key+'"'+agendaAttributes+' data-search-text="'+esc(searchTerms.filter(Boolean).join(" "))+'"'+(isToday?" data-today":"")+'>'+cells.map((content,index)=>{
  const label=timelineColumns(group)[index][0];
  const attention=label==="Coverage"&&agenda?.coverageNeedsAttention?' data-coverage-attention':"";
  if(label==="Actions"&&agenda&&!agenda.receipt){
   content+='<button type="button" class="tertiary agenda-details" aria-expanded="false" aria-label="'+
    esc("Details for "+searchTerms[0])+'"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>';
  }
  return '<td role="cell" data-field="'+label.toLowerCase().replace(" ","-")+'"'+attention+
   (!content||content==="—"?' data-empty':'')+'>'+
   (["Schedule","Amount","Status","Cash left","Coverage","Notes"].includes(label)?
    '<span class="mobile-field-label" aria-hidden="true">'+label+'</span>':"")+(agenda&&label==="Item"?'<span class="agenda-date">'+(agenda.date?paydayLabel(agenda.date):"Undated")+
    (isToday?'<span class="schedule-today">Today</span>':"")+'</span>':"")+content+'</td>';
 }).join("")+'</tr>';
}
function copEstimate(amount,label){
 return '<small class="row-cop-estimate" data-cop-estimate="'+esc(amount)+'" hidden><span></span>'+
  entryHelp(label,"Estimated USD equivalent at the reference rate.")+'</small>';
}
function movementTotal(movements){
 return [movements.reduce((total,movement)=>total+(movement.amount??0),0),
  movements.filter(movement=>movement.amount===null).length];
}
const isUnscheduledTransfer=r=>canSkipRemittance(r)&&!r.due&&!r.arrival&&!r.excludedFromForecast&&!r.skipped;
function withoutTransferDrafts(period,rows){
 const drafts=new Set(rows.filter(isUnscheduledTransfer).map(row=>row.id));
 return {...period,events:period.events.filter(event=>!drafts.has(event.rowId))};
}
function copExpenseSubtotal(period,closed){
 const expenses=period.events.filter(event=>event.type==="expense"&&
  (event.mode==="actual"||(!closed&&event.stays)));
 return movementTotal(expenses.map(event=>({amount:event.mode==="actual"?event.actual:event.plan})));
}
function entrySubtotal(group,rows,figures,closed){
 const line=(label,amount,currency,missing=0,estimate="")=>'<tr role="row"><th role="rowheader" scope="row" colspan="3">'+label+
  '</th><td role="cell" data-field="amount">'+cash(amount,currency)+(missing?'<small>'+missing+' '+(missing===1?"amount":"amounts")+' missing</small>':"")+
  estimate+'</td><td role="cell" colspan="'+(group==="remittances"?4:5)+'"></td></tr>';
 const sumsFor=(currency,predicate)=>{
  const movements=rows.flatMap(row=>row.movements[currency]??[]).filter(predicate);
  return movementTotal(movements);
 };
 if(group==="remittances"){
  const confirmed=(currency,predicate)=>movementTotal(rows.flatMap(({row,movements})=>{
   const posted=currency==="USD"?row.actualDate:row.arrivalActual;
   return posted?(movements[currency]??[]).filter(movement=>movement.actual&&predicate(movement)):[];
  }))[0];
  return line("USD sent",confirmed("USD",movement=>!movement.fee),"USD")+
   line("COP received by remittance",confirmed("COP",movement=>movement.type!=="local-funding"),"COP")+
   line("Colombia funds available",confirmed("COP",movement=>movement.type==="local-funding"),"COP")+
   line("Transfer fees",confirmed("USD",movement=>movement.fee),"USD");
 }
 const currency=group==="usd"?"USD":"COP";
 const [income,incomeMissing]=sumsFor(currency,movement=>movement.type==="income");
 const [expense,expenseMissing]=currency==="COP"?copExpenseSubtotal(figures,closed):sumsFor(currency,movement=>movement.type==="expense");
 const closing=figures.ending;
 const closingLabel=closed?"Confirmed closing balance":"Projected closing balance";
 const detail=closed?"":closing===null?
  (figures.opening===null?"Opening balance missing":"Expected amounts missing"):
  figures.unscheduled?"Includes undated entries":"";
 const endingRow='<tr class="entries-closing" role="row"><th role="rowheader" scope="row" colspan="5">'+closingLabel+'</th>'+
  '<td role="cell" data-field="cash-left"><strong class="'+(closing<0?(closed?"posted-negative":"forecast-negative"):"")+'">'+
  (closing===null?"Unknown":cash(closing,currency))+'</strong>'+(detail?'<small>'+detail+'</small>':"")+
  '</td><td role="cell" colspan="3">'+button('Explain balance','explain-balance:'+currency,'tertiary ledger-quiet')+'</td></tr>';
 return line("Income subtotal",income,currency,incomeMissing)+line("Expense subtotal",expense,currency,expenseMissing,currency==="COP"?copEstimate(expense,"USD estimate for Colombia expense subtotal"):"")+endingRow;
}
function monthExpenseTotals(summary){
 const rows=currencies.map(c=>{
  const figures=summary[c];
  const missing=figures.events.filter(event=>event.type==="expense"&&event.mode==="plan"&&event.plan===null).length;
  const label=c+(c==="USD"?" · includes transfer fees":"");
  return '<tr><th scope="row">'+label+'</th><td>'+cash(figures.plannedExpense,c)+
   (missing?'<small>'+missing+' planned '+(missing===1?"amount":"amounts")+' missing</small>':"")+'</td><td>'+cash(figures.actualExpense,c)+'</td></tr>';
 }).join("");
 return '<div class="entry-group expense-month-totals"><h3>Total expenses for '+monthName(month)+'</h3>'+
  '<p class="muted">Planned totals use expected dates. Cleared totals use posted dates. Remittance principal is shown in the Remittances table.</p>'+
  table(["Currency","Planned","Cleared"],rows,"expense-totals-table","Monthly expense totals")+'</div>';
}
function entries(m,allReports){
 tableMetadata.clear();
 viewSequence=0;
 const closed=Boolean(m.closed);
 const months=keys();
 const previousMonth=months[months.indexOf(month)-1];
 const provisional=Boolean(previousMonth&&!state.months[previousMonth].closed);
 const current=allReports[month];
 const forecasts=Object.fromEntries(currencies.map(c=>[c,entryForecast(current[c],c)]));
 const viewFor=(r,cc,event,extra={})=>{
  const date=event?.date??r.due??"";
  const amount=event?event.amount:r.actual??r.plan;
  const actual=event?.actual??(r.actual!==null);
  const type=event?.type==="card-payment"?"Card repayment":event?.fee?"Expense":r.kind==="transfer"?"Remittance":r.kind==="income"?"Income":"Expense";
  const rowId=event?.rowId??r.id;
  const point=event?forecasts[cc].movementBalances.get(event):forecasts[cc].balances.get(rowId);
  const attention=[];
  if(point?.value<0)attention.push("Cash shortfall");
  if(!date)attention.push("Missing date");
  if(amount===null||amount===undefined)attention.push("Missing amount");
  const status=actual?"Cleared":entryStatus(null,"",type==="Income"?"":date,amount,localDay(),closed);
  return {name:event?.name||r.name,date,amount:amount??null,amounts:[amount,r.fee,r.received],type,
   status,statuses:[status],payment:type==="Card repayment"?"Cash":r.kind==="transfer"?"Cash":r.cardPlan?.name||"Cash",
   payments:type==="Card repayment"?["Cash"]:r.cardPlan?[r.cardPlan.name,...(event?.delta<0?["Cash"]:[])]:["Cash"],attention,
   search:[r.name,event?.name,r.category,r.memo,r.note,r.provider,r.recipient,cc,date,date?paydayLabel(date):"",incomePerson(r),streamName(incomeSource(r)),r.cardPlan?.name,type].filter(Boolean).join(" "),...extra};
 };
 const postedBalances=Object.fromEntries(currencies.map(c=>[c,new Map()]));
 for(const c of currencies){
  for(const day of current[c].timeline)for(const item of day.items)if(item.actual){
   postedBalances[c].set(item.rowId,{value:item.clearedAfter,date:day.date});
  }
 }
 const records=new Map();
 for(const [sourceMonth,period] of Object.entries(state.months)){
  for(const row of period.rows)records.set(row.id,{row,sourceMonth});
 }
 const visible=new Map();
 for(const c of currencies)for(const [rowId,movements] of forecasts[c].entries){
  const record=records.get(rowId);
  if(!record)continue;
  if(!visible.has(rowId))visible.set(rowId,{...record,movements:{}});
  visible.get(rowId).movements[c]=movements;
 }
 const editable=r=>!m.closed&&records.get(r.id)?.sourceMonth===month;
 const correctable=r=>records.has(r.id)&&(r.kind==="income"||r.kind==="expense"&&records.get(r.id).sourceMonth===month);
 const inline=(r,field,label,display)=>{
  const shown=display??esc(r[field]||"—");
  return !editable(r)?shown:'<button type="button" class="inline-cell tertiary" data-inline="'+field+'" data-row="'+esc(r.id)+'" aria-label="'+esc("Edit "+label+" for "+r.name)+'">'+shown+'</button>';
 };
 const cashLeft=(rowId,cc,posted,point)=>{
  const normalize=value=>value!==null&&cc==="COP"?Number(value.toFixed(0))||0:value;
  const actual=normalize(point?point.cleared:posted||closed?postedBalances[cc].get(rowId)?.value??null:null);
  const value=closed?actual:normalize((point??forecasts[cc].balances.get(rowId))?.value??null);
  if(value===null&&actual===null)return "—";
  const tone=value<0?(closed?(provisional?"":"posted-negative"):"forecast-negative"):"";
  const clearedDetail=actual!==null&&actual!==value?'<small>Cleared · '+cash(actual,cc)+'</small>':"";
  return '<span class="cash-left-value"><span class="'+tone+'">'+cash(value,cc)+'</span>'+
   (!closed?'<small>'+(value===null?"Projection unavailable":value<0?"Projected shortfall":"Projected")+'</small>'+clearedDetail:"")+'</span>';
 };
 const after=(r,cc)=>{
  const movements=visible.get(r.id)?.movements[cc]??[];
  const primary=movements.find(movement=>!movement.fee)??movements[0];
  return cashLeft(r.id,cc,primary?.actual);
 };
 const shortfall=(r,cc)=>{
  const value=forecasts[cc].balances.get(r.id)?.value;
  return !closed&&value<0?fundingWarning("Short "+cash(-value,cc).replace(" "+cc,"")):"";
 };
 const paymentPlan=(r,cc,outgoing)=>{
  const posted=outgoing?.actual;
  const value=forecasts[cc].balances.get(r.id)?.value;
  const warning=posted?"":shortfall(r,cc);
  const actionLabel=r.cardPlan?"Change card":!posted&&value<0&&outgoing?.amount>0?"Use card":"Edit payment";
  const edit=editable(r)&&canCorrectCoverage(r)?
   contextualIcon("cover-card:"+r.id,actionLabel,r.name,actionLabel==="Use card"?"use-card":r.cardPlan?"card":"payment"):"";
  if(r.cardPlan){
   const card=r.cardPlan;
   return '<div class="payment-plan"><div class="cell-status-action"><strong>'+esc(card.name)+'</strong>'+edit+'</div>'+warning+
    (card.due?'<small>'+(card.posted?"Paid ":"Pay ")+paydayLabel(card.posted||card.due)+'</small>':"")+'</div>';
  }
  const coverage=posted||closed?"Cash":value==null?"Cash coverage unknown":value>=0?"Cash covers":"Cash short";
  return '<div class="payment-plan"><div class="cell-status-action">'+(warning||'<span class="muted">'+coverage+'</span>')+edit+'</div></div>';
 };
 const editIcon=r=>(editable(r)||correctable(r))?rowIcon("edit","edit:"+r.id,r.name):"";
 const today=localDay();
 const status=(amount,posted,due="",planned=null)=>{
  const label=entryStatus(amount,posted,due,planned,today,closed);
  return '<span class="entry-status is-'+label.toLowerCase().replace(" ","-")+'">'+label+'</span>';
 };
 const removeIcon=r=>(editable(r)||correctable(r))?rowIcon("remove","remove-entry:"+r.id,r.name):"";
 const todayLabel=date=>date===today?'<span class="schedule-today">Today</span>':"";
 const scheduleCell=(r,date,posted=false,arrival="",readOnly=false)=>{
  const repeat=repeatValue(r);
  const dateLabel=date?(posted?"Posted ":"")+date:"Add due date";
  const displayDate=date?paydayLabel(date)+(date.slice(0,4)!==month.slice(0,4)?" "+date.slice(0,4):""):"Add date";
  const repeatLabelText=repeatLabel(r,repeat);
  const unscheduled=!state.rules[r.rule]&&repeat!=="One time";
  const contents='<span class="schedule-date">'+(date?'<time datetime="'+esc(date)+'" aria-label="'+esc(dateLabel)+'">'+esc(displayDate)+'</time>'+todayLabel(date):esc(displayDate))+
   '</span><small>'+esc(repeat==="One time"?"One time":repeatLabelText)+
   (unscheduled?" · Not set":"")+'</small>'+(arrival?'<small>'+esc(arrival)+'</small>':"");
  const schedule=!readOnly&&editable(r)?'<button type="button" class="inline-cell tertiary schedule-cell" data-action="schedule:'+esc(r.id)+
   '" aria-label="'+esc("Edit schedule for "+r.name+": "+dateLabel+(date===today?", today":"")+", "+repeatLabelText+(unscheduled?", not scheduled":""))+'">'+contents+'</button>':
   '<div class="schedule-cell schedule-readonly">'+contents+'</div>';
  return '<div class="schedule-stack">'+schedule+(r.autopay?'<small class="payment-method">Autopay</small>':"")+'</div>';
 };
 const noteCell=r=>{
  const content=r.memo?renderEntryNote(r.memo):"Add note";
  if(!editable(r))return r.memo?'<div class="entry-note-text">'+content+'</div>':"—";
  return '<div class="note-control">'+(r.memo?'<div class="entry-note-text">'+content+'</div>':"")+
   contextualIcon("note:"+r.id,r.memo?"Edit note":"Add note",r.name,r.memo?"note-edit":"note")+'</div>';
 };
 const statusActions=(badge,clear)=>'<div class="status-actions">'+badge+(clear||"")+'</div>';
 const renderRow=({row:r,sourceMonth,movements})=>{
  const tx=r.kind==="transfer", income=r.kind==="income", cc=tx?"USD":r.cc, color=tx?"remittance":r.kind;
  const outgoing=movements[cc]?.find(movement=>!movement.fee);
  const incoming=tx?movements.COP?.[0]:null;
  const fee=tx?movements.USD?.find(movement=>movement.fee):null;
  const date=outgoing?.date??fee?.date??incoming?.date??"";
  const mainAmount=tx&&r.localCoverage?cash(incoming?.amount??null,"COP")+copEstimate(incoming?.amount??0,"USD equivalent of local Colombia funds"):outgoing?inline(r,outgoing.actual?"actual":"plan","amount",tone((income&&outgoing.amount>0?"+":"")+cash(outgoing.amount,cc),color)):"—";
  const arrivalLabel=tx&&incoming&&outgoing?(incoming.actual?"Arrived ":"Arrival ")+(incoming.date||"not set"):"";
  const estimate=!tx&&cc==="COP"&&outgoing&&!outgoing.actual&&outgoing.amount!==null?
   copEstimate(outgoing.amount,"USD estimate for "+r.name):"";
  const postedRate=tx?r.actual!==null&&r.receivedActual!==null:outgoing?.actual;
  const lockedTrm=(tx?r.actual!==null:!income&&cc==="COP"&&outgoing?.actual)?
   '<small class="posting-trm" data-posting-trm="'+esc(r.id)+'">'+esc(postingTrmLabel(r))+'</small>':"";
  const transferAmounts=tx?
   (incoming&&!r.localCoverage?'<small>COP '+(incoming.actual?"received":"expected")+': '+inline(r,incoming.actual?"receivedActual":"received","COP amount",cash(incoming.amount,"COP"))+'</small>':"")+
   (fee?'<small>Fee '+inline(r,fee.actual?"feeActual":"fee","USD fee",cash(fee.amount,"USD"))+'</small>':"")+
   (postedRate?rateLabel(r.actual,r.receivedActual,true):outgoing&&incoming?rateLabel(outgoing.amount,incoming.amount):""):"";
  const draft=tx&&isUnscheduledTransfer(r);
  const outgoingClear=!draft&&(editable(r)||correctable(r))&&(!tx||outgoing)?clearAction(r,tx?"USD":""):"";
  const incomingClear=!r.localCoverage&&!draft&&editable(r)&&tx&&incoming?clearAction(r,"COP"):"";
  const transferStatus=tx?
   (outgoing?'<small>USD</small>'+statusActions(status(outgoing.actual?outgoing.amount:null,r.actualDate,r.due,outgoing.amount),outgoingClear):"")+
   (incoming?'<small>COP</small>'+statusActions(status(incoming.actual?incoming.amount:null,r.arrivalActual),incomingClear):""):"";
  const coverageNeedsAttention=!income&&(Boolean(r.cardPlan)||(!outgoing?.actual&&forecasts[cc].balances.get(r.id)?.value<0));
  const warning=tx&&outgoing&&!outgoing.actual?shortfall(r,cc):"";
  const optionalTransfer=tx&&!r.localCoverage&&!draft&&editable(r)&&canSkipRemittance(r)?coverageCue(r):"";
  return timelineRow([
   "<strong>"+inline(r,"name","name")+"</strong>"+warning+optionalTransfer+
   (income?'<small>'+inline(r,"incomeOwner","household member",esc(incomePerson(r)||"Unassigned"))+' · '+esc(streamName(incomeSource(r)))+'</small>':"")+(schoolEstimated(r)&&r.actual===null?'<small>School estimate</small>':"")+
   (sourceMonth!==month?'<small>Entry from '+monthName(sourceMonth)+'</small>':"")+
   (r.category?"<small>"+inline(r,"category","category")+"</small>":"")+(tx&&r.provider?"<small>"+esc(r.provider)+"</small>":""),
   movement(color,tx?(r.localCoverage?"Covered in Colombia":"Remittance from USD to COP"):income?"Income":"Expense",true),
   scheduleCell(r,date,(outgoing??fee??incoming)?.actual,arrivalLabel),
   mainAmount+transferAmounts+estimate+lockedTrm+(tx?transferEstimate(r):""),
   '<div class="cleared-stack">'+(draft?'<span class="entry-status is-pending">Unscheduled draft</span>':tx?transferStatus:
    statusActions(status(outgoing?.actual?outgoing.amount:null,r.actualDate,income?"":r.due,outgoing?.amount),outgoingClear))+'</div>',
   tx?[movements.USD?after(r,"USD"):"",movements.COP?after(r,"COP"):""].filter(Boolean).join("<br>"):after(r,cc),
   ...(!tx?[income?"—":paymentPlan(r,cc,outgoing)]:[]),
   noteCell(r),
   (editable(r)||correctable(r))?(tx&&!draft&&canSkipRemittance(r)?button("Skip this transfer","skip-transfer:"+r.id,"tertiary contextual-outline"):"")+
    rowActions((r.localCoverage?button("Edit funding plan","edit-funding-plan","tertiary ledger-quiet"):editIcon(r))+removeIcon(r)):""
  ],tx?"remittances":cc.toLowerCase(),[r.name,r.category,r.provider,cc,tx?"remittance":r.kind,
   income?incomePerson(r):"",income?streamName(incomeSource(r)):""],date===today,
   !tx?{date,id:r.id,coverageNeedsAttention}:undefined,viewFor(r,cc,outgoing??fee??incoming));
 };
 const headers=group=>timelineColumns(group).map(([label,description])=>'<span class="entry-column-heading" data-column="'+label.toLowerCase().replace(" ","-")+'"><span class="entry-column-label">'+label+'</span>'+
  entryHelp(label,label==="Cash left"&&closed?"This month is closed. Cash left shows the balance after each posted payment.":description)+'</span>');
 const incomeRow=({row:r})=>{
  const field=r.actual!==null?"actual":"plan";
  const date=r.actual!==null&&r.actualDate?r.actualDate:r.due;
  return '<li class="income-entry" id="'+esc(incomeEntryAnchor(r.id))+'" data-income-date="'+esc(date)+'" tabindex="-1" aria-label="'+esc(r.name)+'">'+
   '<div class="split-head income-entry-title"><strong>'+esc(r.name)+'</strong>'+((editable(r)||correctable(r))?rowActions(editIcon(r)+removeIcon(r)):'')+'</div>'+
   '<div class="income-entry-facts">'+scheduleCell(r,date,r.actual!==null)+
   '<div class="income-entry-amount" aria-label="Amount">'+inline(r,field,"amount",tone(cash(r[field],r.cc),"income"))+'</div></div>'+
   '<div class="income-entry-state" aria-label="Status">'+statusActions(status(r.actual,r.actualDate),(editable(r)||correctable(r))?clearAction(r):"")+'</div>'+
   (schoolEstimated(r)&&r.actual===null?'<small class="payment-method">School estimate</small>':"")+
   '</li>';
 };
 const incomeRows=[...visible.values()].filter(record=>record.row.kind==="income");

 const owners=people();
 if(incomeRows.some(({row:r})=>!incomePerson(r)))owners.push("");
 const next=nextMonth(keys().at(-1));
 const nextPayments=draftMonth(state,next).rows.filter(isIncome).sort(byPayday);
 const incomeIcon=incomePanelIcon;
 const incomeToggle='<button type="button" id="household-income-toggle" class="tertiary" aria-expanded="false" aria-controls="household-income-panel" aria-label="Show household income" data-action-tip="Show household income">'+incomeIcon(false)+'</button>';
 const plus=icon("add");
 const income='<section class="income-panel" id="household-income-panel" aria-labelledby="household-income-heading" hidden><div class="income-panel-heading"><h2 id="household-income-heading">Household income</h2></div>'+

 (m.closed?"":'<div class="actions income-source-actions" role="group" aria-label="Household income actions">'+button(plus+"Add income","add:income","primary income-add")+
 '<details class="income-settings"><summary aria-label="Income settings"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="m10 3-.5 2.4-2 .9-2.2-1.1L3 8.9l1.9 1.6v2.9L3 15l2.3 3.7 2.2-1.1 2 .9L10 21h4l.5-2.5 2-.9 2.2 1.1L21 15l-1.9-1.6v-2.9L21 8.9l-2.3-3.7-2.2 1.1-2-.9L14 3Z"/><circle cx="12" cy="12" r="3"/></svg>Settings</summary><div class="income-settings-panel action-menu-panel">'+
 button('<strong>Manage household members</strong><small>Add people who receive income.</small>',"household-members")+
 button('<strong>Manage income sources</strong><small>Manage paychecks, freelance work, rent and other sources.</small>',"income-sources")+'</div></details></div>')+
 incomeCalendar(current)+'<div class="income-groups">'+owners.map((person,i)=>{
  const byPerson=incomeRows.filter(({row:r})=>incomePerson(r)===person);
  const schedulesForPerson=incomeSchedules(person);
  const sources=[...new Set([...(i<2?["paycheck"]:[]),...byPerson.map(({row:r})=>incomeSource(r)),
   ...schedulesForPerson.map(([,rule])=>incomeSource(rule.template))])];
  const personActionLabel=person?'Add income for '+person:'Add unassigned income';
  const personAction=m.closed?'':'<div class="income-person-actions"><button type="button" class="tertiary ledger-quiet person-add-income" data-income-person="'+esc(person)+'" data-action-tip="'+esc(personActionLabel)+'" aria-label="'+esc(personActionLabel)+'">'+plus+esc(personActionLabel)+'</button></div>';
  return '<div class="income-person-wrapper"><details class="entry-group income-group" data-income-group="'+esc(person)+'"'+(collapsedIncome.has(person)?"":" open")+'>'+
   '<summary aria-label="'+esc('Income section for '+(person||'Unassigned'))+'"><span class="income-person-name">'+esc(person||"Unassigned")+'</span></summary>'+personAction+

   sources.map(source=>{
    const rows=byPerson.filter(({row:r})=>incomeSource(r)===source);
    const label=streamName(source);
    const custom=(state.incomeStreams??[]).some(s=>s.id===source);
    const title=custom&&!m.closed?'<button type="button" class="inline-cell tertiary stream-name" data-stream-edit="'+esc(source)+'" aria-label="'+esc("Rename "+label+" income source")+'">'+esc(label)+'</button>':esc(label);
    const sourceSchedules=schedulesForPerson.filter(([,rule])=>incomeSource(rule.template)===source);
    const scheduleAction="income-schedule:"+i+":"+encodeURIComponent(source);
    const scheduleControl=([key,rule])=>{
     if(m.closed||!person)return '';
     const action=(rule?'Edit schedule':'Set up schedule');
     const description=action+' for '+label;
     return contextualIcon(scheduleAction+(key?':'+encodeURIComponent(key):''),description,person,'calendar').replace('class="','class="income-schedule-icon ');
    };
    const scheduleLine=([key,rule])=>{
     const nextPayment=nextPayments.find(r=>r.rule===key);
     const frequency=rule?.frequency??"No schedule";
     const name=sourceSchedules.length>1?rule.template.name:"";
     const action=(rule?"Edit schedule for ":"Set up schedule for ")+(name||(source==="paycheck"?"paycheck":label));
     const status=name?'<span class="muted"><strong>'+esc(name)+'</strong> · '+esc(frequency)+'</span>':"";
     const control=sourceSchedules.length>1?scheduleControl([key,rule]):'';
     return (status||control?'<div class="income-schedule-row">'+status+control+'</div>':"")+
      (nextPayment?'<p class="payday-preview muted">Next projected '+(source==="paycheck"?"payday":"payment")+': <strong>'+paydayLabel(nextPayment.due)+'</strong></p>':"");
    };
    const scheduleRows=(sourceSchedules.length?sourceSchedules:[[null,null]]).map(scheduleLine).join("");
    const scheduleStatus=sourceSchedules.length<=1?'<span class="income-source-status heading-meta-label"><span>'+esc(sourceSchedules[0]?.[1].frequency??"No schedule")+'</span>'+scheduleControl(sourceSchedules[0]??[null,null])+'</span>':"";
    return '<section class="income-source"><div class="income-source-intro"><div class="income-source-heading heading-meta"><h4>'+title+'</h4>'+scheduleStatus+'</div>'+scheduleRows+'</div>'+
     (rows.length?'<ul class="income-list">'+rows.map(incomeRow).join("")+'</ul>':'<p class="muted">No income from this source this month.</p>')+'</section>';
   }).join("")+(sources.length?"":'<p class="muted">No income entered this month.</p>')+'</details></div>';
 }).join("")+'</div></section>';
 const groups=[["usd",countryHeading("USD"),r=>r.kind!=="transfer"&&r.cc==="USD"],["cop",countryHeading("COP"),r=>r.kind!=="transfer"&&r.cc==="COP"],["remittances",'<span class="entry-heading-icon" aria-hidden="true">'+movement("remittance","Remittances",true)+'</span> Remittances · USD to COP',r=>r.kind==="transfer"]];
 const firstMovement=(record,cc)=>record.movements[cc]?.[0]??
  record.movements.USD?.find(item=>!item.fee)??record.movements.COP?.[0]??record.movements.USD?.[0];
 const byDate=(a,b,cc)=>{
  const first=firstMovement(a,cc), second=firstMovement(b,cc);
  return (first.date||"9999").localeCompare(second.date||"9999")||first.priority-second.priority||
   (forecasts[cc]?first.order-second.order:0);
 };
 const monthEnd=month+"-"+new Date(+month.slice(0,4),+month.slice(5),0).getDate();
 const copFunding=withoutTransferDrafts(current.COP,m.rows);
 const projection=copProjection(copFunding,{start:month+"-01",end:monthEnd});
 const confirmedPlan=r=>m.remittancePlan?.transferId===r.id?m.remittancePlan:null;
 const transferEstimate=r=>{
  if(r.localCoverage)return "";
  const {full,fullUsd}=confirmedPlan(r)??{};
  if(full==null)return "";
  const estimate=fullUsd!=null?'<span>≈ '+cash(fullUsd,"USD")+'</span>':"";
  return '<small class="transfer-estimate"><span>Full transfer estimate</span><span>'+cash(full,"COP")+'</span>'+estimate+'</small>';
 };
 const coverageCue=(r,compact=false)=>{
  const saved=confirmedPlan(r);
  if(saved?.amount===0){
   const projection=copProjection({...copFunding,events:copFunding.events.filter(event=>event.rowId!==r.id||event.mode==="actual")},{
    start:saved.from,end:saved.through,availableOverride:saved.available===""?null:Number(saved.available),
    includeIncome:saved.includeIncome,includeTransfers:saved.includeTransfers
   });
   const covered=projection.target===0&&!projection.incomplete;
   const prior=months[months.indexOf(month)-1];
   const projected=Boolean(saved.available!==""&&saved.available!=null||projection.totals.localIncome||projection.totals.receipts||prior&&!state.months[prior].closed);
   const badge=covered?copCoverageBadge(projected,projected?"Projected COP coverage":"Covered · available COP"):fundingWarning("Review funding plan");
   return compact?badge:'<div class="remittance-optional">'+badge+'</div>';
  }
  return '<div class="remittance-optional" data-cop-coverage hidden><span class="entry-status"></span></div>';
 };
 const planRemittance=r=>'<button type="button" class="tertiary ledger-quiet transfer-row-action" data-plan-remittance="'+esc(r.id)+'">Plan transfer</button>';
 const [copExpenses,missingCopExpenses]=copExpenseSubtotal(current.COP,closed);
 const expenseDefault=copExpenses>0&&!missingCopExpenses?
  '<div class="remittance-expense-summary"><div class="heading-meta"><strong>Colombia expense subtotal</strong><p class="heading-meta-label">'+cash(copExpenses,"COP")+
  ' '+copEstimate(copExpenses,"USD estimate for Colombia expenses")+'</p></div></div>':"";

 const cost=colombiaCost(copFunding,{closed,from:month+"-01",through:monthEnd,plan:m.remittancePlan,provisional});
 const costReference=cost.count?'<div class="colombia-cost-reference" role="group" aria-label="Colombia expense cost in USD"><div class="colombia-cost-title"><strong>Colombia expenses</strong>'+
  entryHelp("Colombia expenses in USD","The USD equivalent of this month’s COP expenses, including credit-funded expenses. This is a cost reference: the bills are already counted in COP. It does not add a USD expense or reduce Cash left. Actual or planned USD transfers and fees affect USD cash separately, once. Prior-month shortfalls can make the funding requirement larger than this month’s costs.")+
  '<small>Monthly cost reference · already counted in COP</small></div><div class="colombia-cost-amount">'+
  (cost.total===null?'Unknown<small>'+cost.missing+' missing '+(cost.missing===1?'amount':'amounts')+'</small>':
   '<span data-colombia-usd-unavailable>USD estimate unavailable</span>'+copEstimate(cost.total,"USD estimate for Colombia expense cost")+'<small>'+cash(cost.total,"COP")+'</small>')+
  '</div><div class="colombia-funding-summary"><strong class="'+(cost.warning?'warning-text':'')+'">'+esc(cost.label)+'</strong><small>'+esc(cost.detail)+'</small></div>'+
  (closed?'<a class="nav-shortcut" href="#expenses-remittances">View remittances</a>':'<div class="colombia-cost-actions"><button type="button" class="tertiary ledger-quiet transfer-row-action" data-plan-remittance>'+ (cost.label==='Needs funding'?'Plan transfer':'Review plan')+'</button><button type="button" class="tertiary ledger-quiet" data-plan-remittance data-local-coverage>Covered in Colombia</button></div>')+
  '</div>':"";

 const renderCopReceipt=(r,event)=>{
  const label=r.localCoverage?(event.actual?"Colombia funds available":"Planned Colombia funds"):event.actual?"Remittance received":"Expected remittance";
  const date=event.date;
  const arrival=date?'<time datetime="'+esc(date)+'">'+esc(paydayLabel(date))+'</time>'+todayLabel(date):"—";
  return timelineRow([
   '<a href="#expenses-remittances">'+label+'</a>',
   movement("remittance",label,true),arrival,tone(cash(event.amount,"COP"),"remittance"),
   "—","—","—","—","—"
  ],"cop",[r.name,label,"remittance","COP"],date===today,{date,id:r.id,receipt:true},viewFor(r,"COP",event));
 };
 const renderUsdTransfer=(r,event)=>{
  const kind=event.fee?"Transfer fee":"USD sent";
  const label=event.actual?kind:event.fee?"Expected transfer fee":"Expected USD sent";
  const date=event.date;
  const schedule=scheduleCell(r,date,event.actual,"",true);
  const point=forecasts.USD.movementBalances.get(event);
  return timelineRow([
   '<div class="transfer-item"><strong>'+esc(r.name)+'</strong><small>'+label+'</small></div>'+
    (!event.fee&&editable(r)&&canSkipRemittance(r)?coverageCue(r):""),
   movement(event.fee?"expense":"remittance",label,true),schedule,
   tone(cash(event.amount,"USD"),event.fee?"expense":"remittance")+(!event.fee?transferEstimate(r):""),
   status(event.actual?event.amount:null,event.actual?date:"",date,event.amount),
   cashLeft(r.id,"USD",event.actual,point),"—","—",
   !closed&&!event.actual&&!event.fee?planRemittance(r):'<a class="transfer-row-action" href="#expenses-remittances">View remittances</a>'
  ],"usd",[r.name,label,"remittance","USD"],date===today,{date,id:r.id},viewFor(r,"USD",event));
 };
 const localUsdReference=r=>{
  const date=r.arrivalActual||r.arrival||r.due, confirmed=r.receivedActual!==null&&Boolean(r.arrivalActual);
  const amount=confirmed?r.receivedActual:r.received;
  const preceding=[...forecasts.USD.movementBalances].filter(([movement])=>movement.date<date);
  const prior=preceding.at(-1)?.[1];
  const point={value:prior?.value??current.USD.opening,cleared:prior?.cleared??current.USD.opening};
  return timelineRow([
   '<div class="transfer-item"><strong>Covered in Colombia</strong><small>No USD sent · local funding reference</small></div>',
   movement("remittance","Local Colombia funding reference",true),
   scheduleCell(r,date,confirmed,"",true),
   cash(0,"USD")+'<small>Funding equivalent</small>'+copEstimate(amount??0,"USD equivalent of local Colombia funding")+'<small>'+cash(amount,"COP")+'</small>',
   copCoverageBadge(!confirmed,confirmed?"Local funds available":"Local funds planned"),
   cashLeft(r.id,"USD",confirmed,point),
   '<span class="muted">No USD cash impact</span>',noteCell(r),
   closed?'<a class="transfer-row-action" href="#expenses-remittances">View funding plan</a>':'<button type="button" class="tertiary ledger-quiet transfer-row-action" data-plan-remittance="'+esc(r.id)+'">Edit funding plan</button>'
  ],"usd",[r.name,"Covered in Colombia","local funding reference","USD","COP"],date===today,{date,id:r.id},viewFor(r,"USD",null,{amount:0,status:confirmed?"Cleared":"Pending"}));
 };
 const excludedUsdTransfer=r=>timelineRow([
  '<div class="transfer-item"><strong>'+esc(r.name)+'</strong>'+
   (confirmedPlan(r)?"":"<small>Outside forecast</small>")+'</div>'+coverageCue(r),
  movement("remittance","Remittance from USD to COP",true),
  scheduleCell(r,r.due,false,"",true),tone(cash(confirmedPlan(r)?0:r.plan,"USD"),"remittance")+transferEstimate(r),
  '<span class="entry-status is-pending">'+(confirmedPlan(r)?"Plan saved":"Scheduled")+'</span>',"—","—","—",
  closed?'<a class="transfer-row-action" href="#expenses-remittances">View remittances</a>':planRemittance(r)
 ],"usd",[r.name,"remittance","outside forecast"],r.due===today,{date:r.due,id:r.id},viewFor(r,"USD",null,{amount:confirmedPlan(r)?0:r.plan}));
 const excludedTransfer=r=>{
  const saved=confirmedPlan(r);
  const clear=saved?null:clearAction(r,"USD");
  return timelineRow([
   '<strong>'+inline(r,"name","name")+'</strong>'+
    (saved?"":coverageCue(r)+'<small>Outside forecast</small>'),
   movement("remittance","Remittance from USD to COP",true),
   scheduleCell(r,r.due,false,!saved&&r.arrival?"Arrival "+paydayLabel(r.arrival):""),
   tone(cash(saved?0:r.plan,"USD"),"remittance")+(saved||r.received===null?"":'<small>Expected '+cash(r.received,"COP")+'</small>')+
    (!saved&&r.fee?'<small>Fee '+cash(r.fee,"USD")+'</small>':"")+transferEstimate(r),
   '<div class="cleared-stack">'+statusActions(saved?coverageCue(r,true):'<span class="entry-status is-pending">Scheduled</span>',clear)+'</div>',
   "—",noteCell(r),
   closed?"":rowActions(planRemittance(r)+editIcon(r))
  ],"remittances",[r.name,"remittance","outside forecast"],r.due===today,undefined,viewFor(r,"USD",null,{amount:saved?0:r.plan}));
 };
 const skippedTransfer=r=>timelineRow([
  "<strong>"+esc(r.name)+"</strong>",
  movement("remittance","Remittance from USD to COP",true),
  r.due?paydayLabel(r.due):"—",
  "—",
  '<span class="entry-status is-pending">Skipped</span>',
  "—","—",
  closed?"":button("Restore transfer","restore-transfer:"+r.id,"tertiary contextual-outline")
 ],"remittances",[r.name,"remittance","skipped"],false,undefined,viewFor(r,"USD",null,{amount:null,status:"Pending"}));
 const renderCardPayment=(id,payment,cc)=>{
  const source=records.get(id.slice(0,-5));
  return timelineRow([
   '<strong>'+esc(source.row.cardPlan.name)+' payment</strong>'+'<small>For '+esc(source.row.name)+'</small>',
   movement("expense","Card payment out",true),'<div class="schedule-stack"><div class="schedule-cell schedule-readonly"><time class="schedule-date" datetime="'+esc(payment.date)+'">'+esc(paydayLabel(payment.date))+'</time>'+todayLabel(payment.date)+'</div></div>',cash(payment.amount,cc),
   status(payment.actual?payment.amount:null,payment.date,payment.date,payment.amount),
   cashLeft(id,cc,payment.actual),
   '<div class="payment-plan"><div class="cell-status-action">'+(payment.actual?'<span class="muted">Paid from cash</span>':shortfall({id},cc)||'<span class="muted">From cash</span>')+
   (!closed&&!payment.actual?button("Record payment","record-card:"+source.row.id,"tertiary ledger-quiet"):"")+'</div></div>',"—",""
  ],cc.toLowerCase(),[source.row.cardPlan.name,"card payment",source.row.name,cc],payment.date===today,{date:payment.date,id,coverageNeedsAttention:!closed&&!payment.actual},viewFor(source.row,cc,payment));
 };
 return '<a href="#cash-flow-timeline" class="mobile-timeline-jump nav-shortcut">'+navigationIcon('timeline')+'Jump to cash flow</a><div class="entries-layout"><section class="expenses-panel" id="cash-flow-timeline" aria-labelledby="cash-flow-heading" tabindex="-1" data-density="'+tableDensity.toLowerCase()+'"><div class="expenses-toolbar" id="expenses-toolbar"><div class="expenses-toolbar-box"><div class="split-head"><h2 id="cash-flow-heading">Cash flow timeline</h2><div class="actions" role="group" aria-label="Cash flow actions">'+
 (m.closed?"":button(plus+"Add expense","add:expense","primary")+'<button type="button" class="secondary" data-plan-remittance>Plan remittance</button>')+incomeToggle+'</div></div>'+
 '<div class="timeline-filter-row" role="group" aria-label="Timeline search and display options"><div class="timeline-query-controls" role="group" aria-label="Find and order transactions"><div class="entry-search" role="search" aria-label="Search this month’s entries"><div class="entry-search-field">'+
 '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5"/><path d="m12 12 4 4" stroke-linecap="round"/></svg>'+
 '<input type="search" id="entry-search" aria-label="Search this month’s entries" placeholder="Search transactions, notes or amounts" value="'+esc(entryQuery)+'">'+
 '<button class="tertiary" type="button" id="clear-entry-search" aria-label="Clear search" hidden>Clear</button></div>'+
 '<p id="entry-search-results" class="muted" role="status"></p></div>'+
 '<button type="button" class="secondary" id="entry-filters" aria-haspopup="dialog">'+filterIcon+'Filters</button><label class="entry-sort-control"><span>Sort</span> <select id="entry-sort">'+Object.entries(sortOptions).map(([value,label])=>'<option value="'+value+'"'+(value===tableSort?' selected':'')+'>'+label+'</option>').join('')+'</select></label></div><div class="timeline-display-controls" role="group" aria-label="Table display"><label class="density-control">Density <select id="table-density">'+options(densities,tableDensity)+'</select></label></div></div>'+
 '<div id="active-entry-filters" class="active-entry-filters" aria-label="Active filters"></div><p id="entry-sort-hint" class="muted" hidden>Cash left follows date order. <button type="button" class="tertiary ledger-quiet" data-reset-sort>Restore date order</button></p><div class="timeline-controls"><nav class="entry-jump-links" aria-label="Jump to timeline section"><span>Jump to</span>'+currencyJump("USD","United States")+currencyJump("COP","Colombia")+
 '<a class="nav-shortcut" href="#expenses-remittances" aria-label="Jump to remittances">'+navigationIcon('transfer')+'<span class="entry-jump-detail">Remittances</span></a></nav>'+
 '<span class="mobile-type-help">'+entryHelp("Type","Income, expenses and remittances").replace('</button>','<span>Entry types</span></button>')+'</span></div></div></div>'+
 groups.map(([group,title,include])=>{
  const entries=[...visible.values()].filter(({row})=>include(row));
  const cc=group.toUpperCase();
  const paymentRows=forecasts[cc]?[...forecasts[cc].entries].flatMap(([id,movements])=>{
   const payment=movements.find(item=>item.type==="card-payment");
   return payment&&records.has(id.slice(0,-5))?[{movements:{[cc]:[payment]},markup:renderCardPayment(id,payment,cc)}]:[];
  }):[];
  const transferRows=forecasts[cc]?[...visible.values()].flatMap(({row,movements})=>
   row.kind==="transfer"&&!isUnscheduledTransfer(row)?(movements[cc]??[]).filter(event=>cc==="COP"?event.amount!==0:!event.fee||event.amount>0).map(event=>
    ({movements:{[cc]:[event]},markup:cc==="COP"?renderCopReceipt(row,event):renderUsdTransfer(row,event)})):[]):[];
  if(group==="usd")for(const r of m.rows.filter(row=>row.localCoverage&&!row.skipped)){
   transferRows.push({movements:{USD:[{date:r.arrivalActual||r.arrival||r.due,priority:-1,order:Number.MIN_SAFE_INTEGER}]},markup:localUsdReference(r)});
  }
  if(group==="usd")for(const r of m.rows.filter(row=>row.excludedFromForecast&&!row.skipped)){
   transferRows.push({movements:{USD:[{date:r.due,priority:1,order:Number.MAX_SAFE_INTEGER}]},markup:excludedUsdTransfer(r)});
  }
  const sorted=[...entries,...paymentRows,...transferRows].sort((a,b)=>byDate(a,b,cc));
  const rowMarkup=sorted.map(record=>record.markup??renderRow(record));
  const todayInTimeline=group!=="remittances"&&today.startsWith(month);
  if(todayInTimeline){
   const boundary=sorted.findIndex(record=>{
    const date=firstMovement(record,cc).date;
    return !date||date>=today;
   });
   rowMarkup.splice(boundary<0?rowMarkup.length:boundary,0,
    '<tr class="today-divider" data-today-divider role="row" tabindex="-1"><td role="cell" colspan="'+
    timelineColumns(group).length+'"><strong>Today</strong> <time datetime="'+today+'">'+paydayLabel(today)+'</time></td></tr>');
  }
  const rows=rowMarkup.join("")+(group==="remittances"?m.rows.filter(r=>r.skipped||r.excludedFromForecast)
   .map(r=>r.skipped?skippedTransfer(r):excludedTransfer(r)).join(""):"");
  const tableLabel={usd:"United States cash flow timeline",cop:"Colombia cash flow timeline",remittances:"Remittances table"}[group];
  const heading='<h3 id="expenses-'+group+'" tabindex="-1">'+title+'</h3>';
  const todayLink=todayInTimeline?'<a class="nav-shortcut timeline-today heading-meta-label" data-jump-today href="#today-'+group+
   '" aria-label="Jump to today in '+cc+'">'+navigationIcon('calendar')+'<span>Today <time datetime="'+today+'">'+paydayLabel(today)+'</time></span></a>':"";
  return '<div class="entry-group" data-entry-group="'+group+'"><div class="entry-group-heading heading-meta">'+heading+todayLink+'</div>'+
   (!closed&&group!=="remittances"&&forecasts[group.toUpperCase()].incomplete?'<p class="muted cop-expense-reference">Upcoming balances are estimates. Undated entries are excluded from the timeline. Missing amounts can leave later balances blank.</p>':"")+
  (group==="cop"&&rows&&!closed?'<p class="muted cop-expense-reference" id="cop-expense-reference"></p>':"")+
   (group==="remittances"?costReference.replace('class="colombia-cost-reference"','class="colombia-cost-reference remittance-cost-reference"'):"")+
   (group==="remittances"&&!m.closed?plannerMarkup(projection,expenseDefault):"")+
   (rows||forecasts[cc]?table(headers(group),rows||'<tr><td colspan="9">No entries in this currency.</td></tr>',
    "entries-table",tableLabel,entrySubtotal(group,entries,current[cc],closed)):'<p class="muted">No entries in this group.</p>')+'<div class="table-empty-state" data-table-empty hidden></div>'+(group==="usd"?costReference:"")+'<p class="full-month-label muted">Totals cover the full month.</p></div>';
 }).join("")+monthExpenseTotals(allReports[month])+'</section>'+income+'</div>';
}
function editStream(trigger){
 const key=trigger.dataset.streamEdit, available=streams();
 const source=(state.incomeStreams??[]).find(s=>s.id===key);
 if(!source)return;
 const form=document.createElement("form");
 form.className="inline-editor stream-editor";
 const name=document.createElement("input");
 name.value=source.name;
 name.required=true;name.maxLength=64;
 name.placeholder="Income source name";
 name.setAttribute("aria-label","Rename income source");
 const submit=document.createElement("button"),cancel=document.createElement("button");
 submit.type="submit";submit.className="primary";submit.textContent="Save";
 cancel.type="button";cancel.className="tertiary";cancel.textContent="Cancel";
 const stop=()=>{form.replaceWith(trigger);trigger.focus();};
 cancel.onclick=stop;
 form.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();stop();}};
 name.oninput=()=>name.setCustomValidity("");
 form.onsubmit=e=>{
  e.preventDefault();
  const label=name.value.trim();
  if(!label||available.some(s=>s.id!==key&&s.name.toLowerCase()===label.toLowerCase())){
   name.setCustomValidity("Enter a unique income source name.");name.reportValidity();return;
  }
  source.name=label;
  update();
  [...document.querySelectorAll("[data-stream-edit]")].find(b=>b.dataset.streamEdit===key)?.focus({preventScroll:true});
 };
 form.append(name,submit,cancel);trigger.replaceWith(form);name.focus();
}
const inlineDates=["due","actualDate","arrival","arrivalActual"];
function clearAction(r,side=""){
 if(r.skipped||(state.months[month].closed&&r.kind==="transfer")||(side==="COP"?r.receivedActual!==null&&r.arrivalActual:r.actual!==null&&r.actualDate))return "";
 const label=side?"Clear "+side:"Clear";
 return '<button type="button" class="tertiary quick-clear ledger-quiet" data-action="clear:'+esc(r.id)+':'+side+'" aria-label="'+
  esc(label+" for "+r.name)+'" title="'+(side?label:"Mark as cleared")+'">'+icon("check")+label+'</button>';
}
function removal(r,sourceMonth=month){
 const incomeSnapshot=r.kind==="income"?JSON.stringify(r):null;
 return {
  message:(r.actual!==null||r.receivedActual!==null||r.feeActual!==null?
   "This changes the cleared cash balance. ":"This changes the forecast. ")+(r.rule?"Other occurrences stay on their existing schedule.":"Only this entry will be removed."),
  run:()=>{
   const m=state.months[sourceMonth];
   if(!m)throw Error("The entry month is no longer available.");
   if(m.closed)throw Error("Reopen the entry month before removing this entry.");
   if(incomeSnapshot!==null&&JSON.stringify(m.rows.find(item=>item.id===r.id))!==incomeSnapshot)throw Error("This income changed. Cancel and review the latest entry before removing it.");
   validatePostingChange(state.months,r,null,localDay());
   m.rows=m.rows.filter(item=>item.id!==r.id);
   if(m.remittancePlan?.transferId===r.id)delete m.remittancePlan;
  }
 };
}
function offerHistoryCorrection(sourceMonth,record,continueAction){
 const periods=correctionMonths(state,sourceMonth,record);
 if(!periods.length)return false;
 const snapshot=JSON.stringify(state);let stored;
 try{if(!shortfallDemo)stored=localStorage.getItem(key);}catch{}
 form("Correct a closed month",'<p><strong>'+esc(record.name)+'</strong></p><p>To correct this entry, reopen '+periods.map(p=>esc(monthName(p))).join(', ')+'. Confirmed closings in these periods will no longer freeze later opening balances. USD and COP cash flow will recalculate independently.</p><p>Previous confirmed amounts and closing notes will be kept. You can close the months again after reviewing the correction.</p><p><button type="button" class="secondary" data-history-backup>Download a full backup</button></p>',()=>{},"Reopen and continue");
 const dialog=$("dialog"),node=dialog.querySelector('form');
 node.querySelector('[data-history-backup]').onclick=downloadBudget;
 node.onsubmit=async e=>{
  e.preventDefault();const submit=node.querySelector('[type="submit"]');submit.disabled=true;
  try{
   if(JSON.stringify(state)!==snapshot||!shortfallDemo&&stored!==undefined&&localStorage.getItem(key)!==stored)throw Error('The budget changed. Cancel and review the latest copy before continuing.');
   const before=state;state=reopenForCorrection(state,sourceMonth,record,localDay());
   if(!save()){state=before;throw Error('Could not save. No months were reopened. Download a backup and try again.');}
   dialog.close();render();await sync?.reconcile();continueAction();
  }catch(error){if(dialog.open)$("form-error").textContent=error.message;else notify('Correction could not continue',error.message);submit.disabled=false;}
 };
 return true;
}
function mobileRemoveExpense(entryId,sourceMonth){
 const record=state.months[sourceMonth]?.rows.find(r=>r.id===entryId);if(!record)return;
 if(offerHistoryCorrection(sourceMonth,record,()=>mobileRemoveExpense(entryId,sourceMonth)))return;
 const snapshot=JSON.stringify(state);let stored;try{if(!shortfallDemo)stored=localStorage.getItem(key);}catch{}
 form('Delete expense','<p>Delete <strong>'+esc(record.name)+'</strong>? This changes the cleared cash balance or forecast. Other occurrences stay unchanged.</p>',()=>{},'Delete expense',null,'danger-button');
 const dialog=$("dialog"),node=dialog.querySelector('form');
 node.onsubmit=e=>{
  e.preventDefault();const submit=node.querySelector('[type="submit"]');submit.disabled=true;
  try{
   if(JSON.stringify(state)!==snapshot||!shortfallDemo&&stored!==undefined&&localStorage.getItem(key)!==stored)throw Error('The budget changed. Cancel and review the latest copy.');
   validatePostingChange(state.months,record,null,localDay());
   const before=state,next=structuredClone(state);next.months[sourceMonth].rows=next.months[sourceMonth].rows.filter(r=>r.id!==entryId);state=next;
   if(!save()){state=before;throw Error('Could not save. The expense has not been deleted.');}
   dialog.close();render();void sync?.reconcile();notify('Expense deleted','Other occurrences were kept. Check the sync indicator for online status.','success');
  }catch(error){$("form-error").textContent=error.message;submit.disabled=false;}
 };
}
function mobileEntry(mode,entryId,sourceMonth=month,cc='USD'){
 const original=entryId?state.months[sourceMonth]?.rows.find(r=>r.id===entryId):null;
 if(entryId&&!original)return;
 const clear=mode==='clear',alreadyPosted=original?.actual!==null&&original?.actual!==undefined&&Boolean(original?.actualDate);
 if(original&&offerHistoryCorrection(sourceMonth,original,()=>mobileEntry(mode,entryId,sourceMonth,cc)))return;
 const currency=original?.cc??cc,sourceClosed=state.months[sourceMonth]?.closed;
 if(sourceClosed){notify('Month is closed','Open Full budget to review or reopen this month.');return;}
 const date=clear?(original.actualDate||localDay()):original?(alreadyPosted?original.actualDate:original.due):(month===localDay().slice(0,7)?localDay():month+'-01');
 let storageBefore;try{if(!shortfallDemo)storageBefore=localStorage.getItem(key);}catch{}
 form(clear?'Mark as cleared':original?'Edit expense':'Add expense',
  '<p class="mobile-form-context">'+esc(clear?original.name+' · Planned '+cash(original.plan,currency):monthName(month))+'</p>'+
  '<div class="mobile-money-fields">'+input('Amount','amount',original?(original.actual??original.plan):'','text','inputmode="decimal" autocomplete="off" required')+
  '<label>Currency<select name="cc"'+(original?' disabled':'')+'>'+options(currencies,currency)+'</select></label></div>'+
  (clear?'':input('What was it for?','name',original?.name??'','text','required maxlength="200" autocomplete="off"'))+
  '<label>Paid with<select name="payment"'+(original&&!canCorrectCoverage(original)?' disabled':'')+'>'+coverageOptions(currency,original?.cardPlan?.name??'Cash',original?.cardPlan?.name)+'</select></label>'+
  input(clear||alreadyPosted?'Posted date':'Date','date',date,'date','required'+(clear||alreadyPosted?' max="'+localDay()+'"':''))+
  (!original?'<label class="mobile-already-cleared"><input type="checkbox" name="cleared"> Already cleared</label><p class="mobile-form-hint">Leave off until it posts. Clear existing bills rather than adding them again.</p>':'')+
  (!clear?'<details><summary>More details</summary>'+'<label>Note<textarea name="note" rows="3" maxlength="'+noteLimit+'">'+esc(original?.memo??'')+'</textarea></label>'+'</details>':'')+
  '<p class="mobile-form-hint">'+(clear?'Use the actual posted amount and date. This records the expense; it does not send a payment.':'One-time entry. For schedules or other planning options, use Full budget.')+'</p>',()=>{},clear?'Confirm cleared':original?'Save changes':'Add expense');
 const dialog=$("dialog"),node=dialog.querySelector('form');node.classList.add('mobile-expense-form');
 if(original){const remove=document.createElement('button');remove.type='button';remove.className='tertiary mobile-delete-expense';remove.textContent='Delete expense';remove.onclick=()=>mobileRemoveExpense(entryId,sourceMonth);node.querySelector('.dialog-body').append(remove);}
 const fields=node.elements;
 fields.cc.onchange=()=>{fields.payment.innerHTML=coverageOptions(fields.cc.value,'Cash');};
 if(fields.cleared)fields.cleared.onchange=()=>{fields.date.max=fields.cleared.checked?localDay():'';fields.date.closest('label').firstChild.textContent=fields.cleared.checked?'Posted date':'Date';};
 let submitted=false;
 node.onsubmit=e=>{
  e.preventDefault();if(submitted)return;
  const submit=node.querySelector('[type="submit"]');submit.disabled=true;
  try{
   if(!shortfallDemo&&storageBefore!==undefined&&localStorage.getItem(key)!==storageBefore)throw Error('The budget changed in another tab. Your draft is still here. Download a backup and review the latest copy before saving.');
   const data=new FormData(node),result=mobileExpenseChange(state,{mode,period:month,sourceMonth,entryId,values:{cc:data.get('cc')??currency,name:data.get('name'),amount:data.get('amount'),payment:data.get('payment')??original?.cardPlan?.name??'Cash',date:data.get('date'),cleared:data.has('cleared'),note:data.get('note')??original?.memo},today:localDay()});
   const before=state;state=result.budget;
   if(!save()){state=before;throw Error('Could not save on this device. Your form is still here; free up storage or download a backup before retrying.');}
   submitted=true;
   const changed=state.months[result.sourceMonth].rows.find(r=>r.id===result.entryId);
   mobileExpenses.saved(changed.actual!==null&&Boolean(changed.actualDate));
   dialog.close();render();void sync?.reconcile();
   notify(clear?'Expense cleared':original?'Expense updated':'Expense added','Saved on this device. Check the sync indicator for online status.','success');
  }catch(error){$("form-error").textContent=error.message;submit.disabled=false;}
 };
 fields.amount.focus();fields.amount.select();
}
function clearEntry(r,side,sourceMonth=month){
 const m=state.months[sourceMonth];
 const isCOP=side==="COP", isSend=side==="USD";
 if(!r||r.skipped||m.closed||(isCOP?r.receivedActual!==null&&r.arrivalActual:r.actual!==null&&r.actualDate))return;
 const cc=side||r.cc, expected=isCOP?r.arrival:r.due, today=localDay();
 const date=isCOP?r.arrivalActual:r.actualDate;
 const draft=date||(expected&&expected<=today?expected:"");
 const plan=isCOP?r.received:r.plan;
 const postedAmount=isCOP?r.receivedActual:r.actual;
 form(isCOP?"Confirm COP received":isSend?"Confirm USD sent":"Mark as cleared",
  '<p><strong>'+esc(r.name)+'</strong> · Planned '+cash(plan,cc)+'</p>'+
  (r.kind==="expense"&&r.cardPlan?'<p>Payment method · '+esc(r.cardPlan.name)+'</p>':"")+
  '<p class="muted">Use the amount and date shown by your bank or transfer provider.</p><div class="fields">'+
  number(isCOP?"COP deposited":isSend?"USD sent, excluding fee":"Posted amount · "+cc,"amount",postedAmount??plan,'min="0" required')+
  input(isCOP?"Date received":"Posted date","posted",draft,"date",'max="'+today+'" required')+
  (isSend?number("USD fee","fee",r.feeActual??r.fee??0,'min="0" required'):"")+
  '</div>',d=>{
   const posted=d.get("posted"), amount=n(d,"amount");
   const change=isCOP?{receivedActual:amount,arrivalActual:posted}:
    {actual:amount,actualDate:posted,...(isSend?{feeActual:n(d,"fee")}:{})};
   const next={...r,...change};
   if(next.excludedFromForecast)delete next.excludedFromForecast;
   updateExpenseCredit(r,next);
   validatePostingChange(state.months,r,next,today);
   Object.assign(r,next);
   if(!next.excludedFromForecast)delete r.excludedFromForecast;
  },isCOP?"Confirm receipt":isSend?"Confirm sent":"Confirm cleared");
}
const inlineAmounts=["plan","actual","received","receivedActual","fee","feeActual"];
function updateRepeat(start,edited,frequency){
 if(frequency!=="One time"&&!edited.due)throw Error("Set an expected date first.");
 const ruleKey=edited.rule||id();
 const sameEntry=(a,b)=>a.due===b.due&&a.kind===b.kind&&a.cc===b.cc&&a.name.trim().toLowerCase()===b.name.trim().toLowerCase();
 if(frequency==="One time"){delete state.rules[ruleKey];edited.rule=null;}
 else{
  edited.rule=ruleKey;
  const previous=state.rules[ruleKey];
  const template={...edited};
  if(previous&&usesSchoolCalendar(previous)&&schoolEstimated(edited))template.plan=previous.template.plan;
  state.rules[ruleKey]={frequency,anchor:edited.due,day:+edited.due.slice(8),template,from:start,schoolPay:previous?.schoolPay};
 }
 if(edited.kind==="expense")edited.cadenceChoice=frequency;
 for(const k of keys().filter(k=>k>=start&&!state.months[k].closed)){
  const keep=state.months[k].rows.filter(x=>x.rule!==ruleKey||x.id===edited.id||
   (k===start&&x.due<edited.due)||x.actual!==null||x.receivedActual!==null||x.feeActual!==null||x.skipped||x.excludedFromForecast);
  const added=edited.rule?generated(state.rules[ruleKey],k,ruleKey).filter(x=>!sameEntry(x,edited)&&!keep.some(y=>sameEntry(x,y))):[];
  state.months[k].rows=[...keep,...added];
 }
}
function editCell(button){
 const m=state.months[month], field=button.dataset.inline, r=m.rows.find(x=>x.id===button.dataset.row);
 if(m.closed||!r||![...inlineDates,...inlineAmounts,"name","category","incomeOwner","repeats"].includes(field))return;
 const form=document.createElement("form");
 form.className="inline-editor";
 const fieldInput=document.createElement(field==="repeats"?"select":"input");
 if(field==="repeats"){
  for(const value of schedules)fieldInput.add(new Option(repeatLabel(r,value),value));
  fieldInput.value=repeatValue(r);
 }else{
  fieldInput.type=inlineDates.includes(field)?"date":inlineAmounts.includes(field)?"number":"text";
   fieldInput.value=field==="incomeOwner"?incomePerson(r):r[field]??"";
 }
 fieldInput.setAttribute("aria-label",button.getAttribute("aria-label"));
 if(fieldInput.type==="number"){fieldInput.step="any";fieldInput.min="0";}
 if(field==="name")fieldInput.required=true;
 const ok=document.createElement("button"), cancel=document.createElement("button");
 ok.type="submit";ok.className="primary";ok.textContent="Save";
 cancel.type="button";cancel.className="tertiary";cancel.textContent="Cancel";
 const stop=()=>{form.replaceWith(button);button.focus();};
 cancel.onclick=stop;
 form.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();stop();}};
 form.onsubmit=e=>{
  e.preventDefault();
  if(field==="repeats"){
   try{updateRepeat(month,r,fieldInput.value);update();}
   catch(err){fieldInput.setCustomValidity(err.message);fieldInput.reportValidity();}
   return;
  }
  const value=fieldInput.type==="number"?(fieldInput.value===""?null:fieldInput.valueAsNumber):fieldInput.value.trim();
  const next={...r,[field]:value};
  updateExpenseCredit(r,next);
  let error="";
  if(!next.name)error="Enter an entry name.";
  else if(next.due&&next.due.slice(0,7)!==month)error="Use an expected date in the selected month.";
  else{
   try{validatePostingChange(state.months,r,next,localDay());}
   catch(err){error=err.message;}
  }
  if(error){fieldInput.setCustomValidity(error);fieldInput.reportValidity();return;}
  if(field==="incomeOwner"){
   const person=incomePerson({name:"",incomeOwner:value});
   r.incomeGroup=incomeSource(r);
   r.incomeOwner=person;
  }else {
   if(field==="plan"&&value!==r.plan&&estimatedPaycheck(r))r.note="";
   r[field]=value;
   if(next.cardPlan!==r.cardPlan)r.cardPlan=next.cardPlan;
  }
  if(field==="due"&&schoolEstimated(r))refreshSchoolEstimates(state);
  update();
  [...document.querySelectorAll("[data-inline]")].find(b=>b.dataset.row===r.id&&b.dataset.inline===field)?.focus({preventScroll:true});
 };
 fieldInput.oninput=()=>fieldInput.setCustomValidity("");
 form.append(fieldInput,ok,cancel);button.replaceWith(form);fieldInput.focus();
}
function categoryResult(all,key,name,cc){
 let carry=0, out;
 for(const k of keys()){
 const a=state.months[k].allocations.find(x=>x.name===name&&x.cc===cc);
 const x=all[k][cc].events;
 const actual=x.filter(e=>e.category===name&&e.type==="expense"&&e.mode==="actual").reduce((total,e)=>total+(e.actual??0),0);
 const remaining=x.filter(e=>e.category===name&&e.type==="expense"&&e.mode==="plan"&&e.stays).reduce((total,e)=>total+(e.plan??0),0);
 const incoming=carry, available=(a?.amount??0)+incoming;
 carry=a?.roll?available-(state.months[k].closed?actual:actual+remaining):0;
 if(k===key){out={incoming,available,actual,remaining};break;}
 }
 return out;
}
function categories(m,all){
 return '<section><div class="split-head"><h2>Category budgets</h2>'+(m.closed?"":button("Add category budget","allocation","primary"))+'</div><p class="muted">Set money aside for a category. Assign entries the same category name to see spending against it.</p>'+
 (m.allocations.length?table(["Category","Set aside","Carry-in","Actual spent","Remaining planned","Projected left",""],m.allocations.map((a,i)=>{
 const x=categoryResult(all,month,a.name,a.cc);
 return tr([esc(a.name)+(a.roll?"<small>Rolls forward</small>":""),cash(a.amount,a.cc),cash(x.incoming,a.cc),cash(x.actual,a.cc),cash(x.remaining,a.cc),cash(x.available-x.actual-x.remaining,a.cc),m.closed?"":rowActions(rowIcon("edit","allocation:"+i,a.name)+rowIcon("remove","remove-allocation:"+i,a.name))]);}).join("")):
 '<p>No category budgets yet. Start with an annual or irregular expense.</p>')+'</section>';
}
function scenarios(m,summary){
 const available=m.rows.filter(r=>r.kind==="income"&&incomeSource(r)==="paycheck"&&r.cc==="USD"&&r.actual===null);
 const active=selected.filter(i=>available.some(r=>r.id===i));
 const rows=state.scenarios.map((s,i)=>{
 const net=netEstimate(s);
 let end=null,low=null;
 if(!m.closed&&active.length&&net!==null&&net>=0){
  const preview=structuredClone(state);
  applyScenario(preview,month,active,net);
  const x=report(preview)[month].USD;end=x.ending;low=x.low;
 }
 return tr([esc(s.name),cash(s.gross,"USD"),cash(net,"USD"),cash(end,"USD"),cash(low,"USD"),
 rowActions(rowIcon("edit","scenario:"+i,s.name)+(net!==null&&net>=0&&active.length&&!m.closed?button("Review income replacement","apply:"+i,"tertiary contextual-outline"):""))]);
 }).join("");
 return '<section><div class="split-head"><h2>Compare income scenarios</h2>'+button("Add scenario","scenario","primary")+'</div><p class="muted">Select the planned USD paychecks to replace with a scenario’s monthly take-home estimate. Cleared and unselected income stays in place.</p>'+
 (!m.closed&&available.length?'<fieldset><legend>Paychecks to model</legend>'+available.map(r=>'<label style="display:block"><input type="checkbox" data-choose="'+r.id+'" '+(active.includes(r.id)?"checked":"")+'> '+esc(r.name)+' · '+esc(r.due||"Undated")+' · '+cash(r.plan,"USD")+'</label>').join("")+'</fieldset>':'<p class="muted">Add a planned USD income entry in an open month to preview an offer.</p>')+
 '<p>Current USD closing <strong>'+cash(summary.USD.ending,"USD")+'</strong> · Lowest dated balance <strong>'+cash(summary.USD.low,"USD")+'</strong></p>'+
 table(["Scenario","Annual gross","Monthly take-home","Preview closing","Preview lowest dated",""],rows)+'</section>';
}
function entry(old={},kind=old.kind,quotedDraft=false,focusPayment=false,sourceMonth=month){
 const incomeSnapshot=old.id&&kind==="income"?JSON.stringify(old):null;
 const r={...row(sourceMonth,{kind}),...old};
 const recurring=state.rules[r.rule];
 const initialRepeat=recurring?.frequency??(old.id?repeatValue(r):r.kind==="expense"?"Monthly":"One time");
 const tx=r.kind==="transfer";
 const title=(old.id?"Edit ":"Add ")+(tx?"remittance":r.kind);
 const cc=tx?"USD":r.cc;
 const chosenStream=old.id?incomeSource(r):"";
 const archived=archivedSources();
 const expense=r.kind==="expense";
 const canEditPayment=canCorrectCoverage(r);
 const selectedPayment=r.cardPlan?.name??"Cash";
 let newMember="";
 form(title,(sourceMonth!==month?'<p class="muted">Saved in '+esc(monthName(sourceMonth))+'. Cleared cash uses the posted date. Changes update this original entry.</p>':'')+'<fieldset class="form-section"><legend>Entry details</legend><div class="fields">'+input("Name","name",r.name,"text","required")+
 (!tx?select("Currency","cc",currencies,cc):"")+(r.kind==="income"?
 '<div class="entry-select"><label for="entry-income-owner">Received by</label><select id="entry-income-owner" name="incomeOwner" aria-describedby="entry-income-owner-hint"><option value=""'+(!incomePerson(r)?' selected':'')+'>Unassigned</option>'+people().map(name=>'<option value="'+esc(name)+'"'+(name===incomePerson(r)?' selected':'')+'>'+esc(name)+'</option>').join("")+'</select><small id="entry-income-owner-hint">Who received the money.</small></div>'+
 '<div class="entry-select"><div class="field-help"><label for="entry-income-source">Income source</label><button type="button" class="help-icon" aria-label="About income sources" aria-describedby="income-source-tip">ⓘ</button><span id="income-source-tip" role="tooltip">One person can have several income sources.</span></div><select id="entry-income-source" name="incomeGroup" aria-describedby="entry-income-source-hint" required><option value="">Choose a source</option>'+streams().filter(s=>s.id===chosenStream||!archived.has(s.id)).map(s=>'<option value="'+esc(s.id)+'"'+(s.id===chosenStream?' selected':'')+'>'+esc(s.name)+(archived.has(s.id)?" (archived)":"")+'</option>').join("")+'</select><small id="entry-income-source-hint">What generated it, such as a paycheck or rent.</small></div>'+
 '<div class="full member-editor"><button type="button" class="tertiary" data-new-member aria-expanded="false" aria-controls="new-entry-member">Add household member</button>'+
 '<div id="new-entry-member" hidden><label>Name <input type="text" maxlength="64" autocomplete="off"></label><button type="button" data-use-member>Use this name</button><p role="alert"></p></div></div>':input("Category","category",r.category))+
 (tx?select("Transfer provider","provider",["Unspecified","Western Union","Remitly","Other"],r.provider||"Unspecified"):"")+'</div></fieldset>'+
 '<fieldset class="form-section"><legend>Plan and schedule</legend><div class="fields">'+input(tx?"Expected send date":"Expected date","due",r.due,"date",quotedDraft?"required":"")+
 '<label>Repeats<select name="frequency">'+schedules.map(value=>'<option value="'+value+'"'+(value===initialRepeat?' selected':'')+'>'+repeatLabel(r,value)+'</option>').join("")+'</select></label>'+
 number(tx?"Planned USD sent":"Planned amount","plan",r.plan,'min="0"')+
 (tx?number("Quoted rate · COP per USD","quote",null,'min="0.0001"')+
 number("Estimated COP","received",r.received,'min="0"')+input("Expected arrival","arrival",r.arrival,"date",quotedDraft?"required":"")+
 number("Expected USD fee","fee",r.fee,'min="0"'):"")+
 (old.id?select("Apply changes to","scope",["This occurrence","This and future occurrences"],"This occurrence"):"")+
 (r.kind==="expense"?'<label class="full autopay-field"><span><input type="checkbox" name="autopay" '+(r.autopay?"checked":"")+'> Autopay</span><small>Marks an automatic payment. Clear it once it posts.</small></label>':"")+
 '</div><p class="form-hint">A date puts the entry on the timeline. A repeat schedule also creates future occurrences.</p></fieldset>'+
 (expense?'<fieldset class="form-section"><legend>Coverage</legend><div class="fields">'+
  (canEditPayment?'<label>Pay with<select name="paymentCard">'+coverageOptions(cc,selectedPayment,r.cardPlan?.name)+'</select></label><button type="button" class="tertiary card-picker-shortcut" data-manage-picker-cards>Manage cards</button>':
   '<p class="full"><strong>Pay with</strong> · '+esc(r.cardPlan?.name??"Cash")+'</p>')+
  '</div><p class="form-hint">'+(canEditPayment?
   (r.actual===null?"Choosing a card or credit line shifts its share of this expense out of projected cash.":"Correcting the payment method updates Cash left and keeps the posted date and amount.")+
   " Payment options follow the expense currency. Add nicknames in Manage cards.":"Coverage is locked for a closed posting month or a recorded card payment.")+'</p></fieldset>':"")+
 '<fieldset class="form-section"><legend>Cleared amounts</legend><div class="fields">'+
 number(tx?"Actual USD sent":"Cleared amount","actual",r.actual,'min="0"')+
 input(tx?"Actual send date":"Posted date","actualDate",r.actualDate,"date")+
 (tx?number("COP received","receivedActual",r.receivedActual,'min="0"')+input("Actual arrival","arrivalActual",r.arrivalActual,"date")+
 number("Actual USD fee","feeActual",r.feeActual,'min="0"'):"")+
 '</div><p class="form-hint">Use the amount and date that actually posted.</p></fieldset>'+
 (tx?'<p class="muted">Update the quote while planning. Once the transfer arrives, enter the COP actually deposited. A new quote only changes the estimate.</p>':"")+
 (quotedDraft?'<p id="quoted-remittance-total" role="status"></p>':"")+
 (r.note?'<p class="muted">'+esc(r.note)+'</p>':"")+
 (r.marker&&!r.due&&!markerCadence(r.marker)?'<p>Imported due note: '+esc(r.marker)+'. Choose a date to include this entry on the timeline.</p>':""),
 d=>{
 const m=state.months[sourceMonth];
 if(!m)throw Error("The entry month is no longer available.");
 if(m.closed)throw Error("Reopen the entry month before editing this entry.");
 if(incomeSnapshot!==null&&JSON.stringify(m.rows.find(item=>item.id===old.id))!==incomeSnapshot)throw Error("This income changed. Your draft is still here. Cancel and review the latest entry before saving.");
 const frequency=d.get("frequency");
 const edited={...r,name:d.get("name").trim(),category:d.get("category")?.trim()??r.category,cc:tx?"USD":d.get("cc")};
 if(r.kind==="expense"){edited.cadenceChoice=frequency;edited.autopay=d.has("autopay");}
 if(r.kind==="income"){
  edited.incomeOwner=incomePerson({name:"",incomeOwner:d.get("incomeOwner")});
  edited.incomeGroup=d.get("incomeGroup");
 }
 if(!edited.name)throw Error("Enter an entry name.");
 for(const k of ["plan","actual","received","receivedActual","fee","feeActual"])edited[k]=n(d,k);
 if(canEditPayment){
  const card=d.get("paymentCard");
  const existing=r.cardPlan;
  const amount=edited.actual??edited.plan;
  const cards=paymentGroups(edited.cc).flatMap(([,names])=>names);
  if(edited.cc===r.cc&&existing)cards.push(existing.name);
  if(card!=="Cash"&&!cards.includes(card))throw Error("Choose a payment option for the expense currency.");
  if(card==="Cash")edited.cardPlan=null;
  else if(card!==existing?.name||existing?.due&&(edited.plan!==r.plan||edited.actual!==r.actual)){
   if(!(amount>0))throw Error("Enter a positive expense amount to use a card.");
   edited.cardPlan=existing?
    {...existing,name:card,charge:Math.min(existing.charge,amount)}:
    {name:card,charge:amount,due:"",posted:"",fullExpense:true};
   if(edited.actual!==null&&card!==existing?.name&&!edited.cardPlan.due)edited.cardPlan.appliesToPosted=true;
  }
 }
 if(edited.plan!==r.plan&&estimatedPaycheck(r))edited.note="";
 if(tx){
  edited.provider=d.get("provider")==="Unspecified"?"":d.get("provider");
  const quote=n(d,"quote");
  if(quote!==null&&edited.plan===null)throw Error("Enter the planned USD sent to use the quoted exchange rate.");
  if(quote!==null){edited.received=Math.round(edited.plan*quote);edited.note="Expected COP uses the quoted rate; fees are tracked separately.";}
 }
 for(const k of ["due","actualDate","arrival","arrivalActual"])edited[k]=d.get(k)||"";
 if(edited.due&&edited.due.slice(0,7)!==sourceMonth)throw Error("Use a planned date in "+monthName(sourceMonth)+". Actual and arrival dates can fall in another month.");
 if(quotedDraft&&edited.arrival<edited.due)throw Error("Use an expected arrival on or after the expected send date.");
 updateExpenseCredit(r,edited);
 if(edited.excludedFromForecast&&!canSkipRemittance(edited))delete edited.excludedFromForecast;
 validatePostingChange(state.months,old.id?r:null,edited,localDay());
 const propagate=!old.id||d.get("scope")==="This and future occurrences"||frequency!==(recurring?.frequency??"One time");
 if(old.id&&d.get("scope")==="This occurrence"&&frequency!==(recurring?.frequency??"One time")&&recurring)throw Error("To change the schedule, select This and future occurrences.");
 if(propagate)updateRepeat(sourceMonth,edited,frequency);
 const current=m.rows;
 const index=current.findIndex(x=>x.id===edited.id);
 if(index<0)current.push(edited);else current[index]=edited;
 if(tx&&m.remittancePlan?.transferId===edited.id&&!edited.excludedFromForecast){
  m.remittancePlan.amount=edited.received;
 }
 if(schoolEstimated(edited))refreshSchoolEstimates(state);
 if(newMember&&edited.incomeOwner===newMember)(state.householdMembers??=[]).push(newMember);
 },old.id?"Save changes":title,old.id?removal(old,sourceMonth):null);
 if(canEditPayment){
  const fields=$("dialog").querySelector("form").elements;
  fields.cc.addEventListener("change",()=>{
   const sameCurrency=fields.cc.value===r.cc;
   fields.paymentCard.innerHTML=coverageOptions(fields.cc.value,sameCurrency?selectedPayment:"Cash",
    sameCurrency?r.cardPlan?.name:undefined);
  });
  $("dialog").querySelector("[data-manage-picker-cards]").onclick=()=>manageCards(()=>{
   const selected=fields.paymentCard.value;
   fields.paymentCard.innerHTML=coverageOptions(fields.cc.value,selected,selected);
  });
  if(focusPayment)fields.paymentCard.focus();
 }
 if(quotedDraft){
  const fields=$("dialog").querySelector("form").elements;
  const showTotal=()=>{
   const principal=fields.plan.valueAsNumber, fee=fields.fee.valueAsNumber;
   $("quoted-remittance-total").textContent=Number.isFinite(principal)&&Number.isFinite(fee)?
    "Total expected USD charged: "+cash(principal+fee,"USD"):"";
  };
  fields.plan.addEventListener("input",showTotal);
  fields.fee.addEventListener("input",showTotal);
  showTotal();
 }
 if(r.kind==="income"){
  const dialog=$("dialog");
  const fields=dialog.querySelector("form").elements;
  const help=dialog.querySelector(".field-help");
  const helpButton=help.querySelector("button");
  helpButton.onclick=()=>{helpButton.focus();help.classList.remove("is-dismissed");};
  help.onfocusin=()=>help.classList.remove("is-dismissed");
  help.onpointerenter=()=>help.classList.remove("is-dismissed");
  help.onkeydown=e=>{
   if(e.key==="Escape"&&!help.classList.contains("is-dismissed")){
    e.preventDefault();
    e.stopPropagation();
    help.classList.add("is-dismissed");
   }
  };
  const trigger=dialog.querySelector("[data-new-member]");
  const editor=$("new-entry-member");
  const nameField=editor.querySelector("input");
  const error=editor.querySelector('[role="alert"]');
  const setEditor=open=>{
   editor.hidden=!open;
   trigger.setAttribute("aria-expanded",String(open));
   error.textContent="";
   if(open)nameField.focus();
  };
  trigger.onclick=()=>setEditor(editor.hidden);
  const useMember=()=>{
   const name=nameField.value.trim();
   if(!name||people().some(person=>person.toLowerCase()===name.toLowerCase())){
    error.textContent="Enter a new household member’s name.";
    nameField.focus();
    return;
   }
   if(newMember)Array.from(fields.incomeOwner.options).find(option=>option.value===newMember)?.remove();
   newMember=name;
   fields.incomeOwner.add(new Option(name,name,true,true));
   fields.incomeOwner.dispatchEvent(new Event("change"));
   setEditor(false);
   fields.incomeOwner.focus();
  };
  editor.querySelector("[data-use-member]").onclick=useMember;
  nameField.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();useMember();}};
  if(old.id)return;
  let customRepeat=false;
  fields.frequency.onchange=()=>{customRepeat=true;};
  fields.incomeGroup.onchange=fields.incomeOwner.onchange=()=>{
   if(customRepeat)return;
   const person=incomePerson({name:"",incomeOwner:fields.incomeOwner.value});
   const cadence=salaryCadence(fields.incomeGroup.value);
   fields.frequency.value=cadence==="Not set"?"One time":cadence;
  };
 }
}
function manageCards(onSaved){
  const accountFields=[
   ["cards","US · USD credit cards"],
   ["colombiaCards","COL · COP credit cards"],
   ["colombiaCreditLines","COL · COP credit lines"]
  ];
  const dialog=onSaved?$("card-settings-dialog"):$("dialog");
  form("Manage cards",'<p class="form-hint">Enter one nickname per line. Existing expenses keep their selected payment method.</p>'+
   accountFields.map(([key,label])=>'<label>'+label+'<textarea name="'+key+'" rows="3">'+esc((state[key]??[]).join("\n"))+'</textarea></label>').join(""),d=>{
   const lists=Object.fromEntries(accountFields.map(([key])=>
    [key,[...new Set(d.get(key).split(/\r?\n/).map(name=>name.trim()).filter(Boolean))]]));
   if(Object.values(lists).flat().some(name=>name.length>80||name.toLowerCase()==="cash"))
    throw Error("Use nicknames of up to 80 characters, excluding Cash.");
   if(lists.colombiaCards.some(name=>lists.colombiaCreditLines.some(line=>line.toLowerCase()===name.toLowerCase())))
    throw Error("Use distinct nicknames for Colombia credit cards and credit lines.");
   Object.assign(state,lists);
   if(onSaved){
    save();
    onSaved();
    return false;
   }
  },"Save payment methods",null,"primary",dialog);
 }
function action(raw){
 const [a,arg,side,ruleId]=raw.split(":"), m=state.months[month];
 if(a==='explain-balance'&&currencies.includes(arg)&&m){
  const x=balanceBreakdown(state,month,arg);
  const line=(label,value)=>'<div><dt>'+label+'</dt><dd>'+cash(value,arg)+'</dd></div>';
  form('Explain '+arg+' balance','<p>'+esc(monthName(month))+' · '+(m.closed?'Confirmed closing and calculated cash':'Projected closing, not a bank-confirmed balance')+'</p><dl class="balance-explanation">'+
   line('Opening cash',x.opening)+line('Net cleared cash movements',x.clearedChange)+line('Cleared cash balance',x.clearedBalance)+line('Net pending cash movements',x.pendingChange)+line('Projected closing cash',x.projected)+(x.confirmed!==null?line('Saved confirmed closing',x.confirmed):'')+'</dl><p>'+esc(x.previous?'Opening cash carries from '+monthName(x.previous)+(x.confirmedOpening?'’s confirmed closing.':'’s projected closing.'):'Opening cash is the saved starting balance for the first month. It may have been entered or imported; the app cannot verify it against your bank.')+'</p>'+
   (x.creditFunded?'<p>'+cash(x.creditFunded,arg)+' of expenses is assigned to credit and is not deducted from cash here. A recorded card repayment reduces cash separately.</p>':'')+
   '<h3>Movements behind the balance</h3>'+table(['Entry','Date','State','Cash change'],x.movements.map(v=>tr(['<button type="button" class="tertiary ledger-quiet" data-action="balance-entry:'+esc(v.id.replace(/:card$/,''))+':'+v.sourceMonth+'">'+esc(v.name)+'</button>',esc(v.date||'Undated'),v.posted?'Cleared':'Planned',cash(v.delta,arg)])).join(''),'','Cash movements')+'<p>Zero amounts remain real entries. Missing amounts make the projection unavailable. Planned dates do not prove a payment cleared.</p>',()=>false,'Done');return;
 }
 if(a==='balance-entry'){
  $("dialog").close();if(!state.months[side])return;month=side;tab='Entries';
  entryQuery="";tableFilters=emptyFilters();tableSort="date-asc";render();
  const target=[...document.querySelectorAll('[data-entry-row]')].find(n=>n.dataset.entryRow===arg);
  if(target)arriveAt(target,{block:'center'});return;
 }
 if(a==='edit-funding-plan'){document.querySelector("[data-open-planner]")?.click();return;}
 if(['edit','remove-entry','clear'].includes(a)){
  const source=Object.entries(state.months).find(([,period])=>period.rows.some(r=>r.id===arg&&r.kind==='income'));
  if(source){
   const [sourceMonth,period]=source,record=period.rows.find(r=>r.id===arg);
   if(offerHistoryCorrection(sourceMonth,record,()=>action(raw)))return;
   if(a==='edit')entry(record,'income',false,false,sourceMonth);
   else if(a==='remove-entry'){
    const remove=removal(record,sourceMonth);
    form('Remove income','<p><strong>'+esc(record.name)+'</strong></p><p>'+esc(remove.message)+'</p>',remove.run,'Remove income',null,'danger-button');
   }else clearEntry(record,side,sourceMonth);
   return;
  }
  const record=m?.rows.find(r=>r.id===arg);
  if(record&&['expense','income'].includes(record.kind)&&offerHistoryCorrection(month,record,()=>action(raw)))return;
 }
 if((a==="skip-transfer"||a==="restore-transfer")&&m&&!m.closed){
  const r=m.rows.find(item=>item.id===arg);
  if(!canSkipRemittance(r))return;
  const skipping=a==="skip-transfer";
  if(skipping)r.skipped=true;
  else delete r.skipped;
  update();
  const nextAction=(skipping?"restore-transfer:":"skip-transfer:")+arg;
  [...document.querySelectorAll("[data-action]")].find(control=>control.dataset.action===nextAction&&control.getClientRects().length)
   ?.focus({preventScroll:true});
  return;
 }
 if(a==="remove-entry"&&m&&!m.closed){
  const r=m.rows.find(item=>item.id===arg);
  if(!r)return;
  const remove=removal(r);
  form("Remove entry",'<p><strong>'+esc(r.name)+'</strong></p><p>'+esc(remove.message)+'</p>',remove.run,"Remove entry",null,"danger-button");
  return;
 }
 if(a==="clear"&&m){clearEntry(m.rows.find(r=>r.id===arg),side);return;}
 if(a==="copy-option-c"){
  if(month)return;
  try{
   const copy=restore(JSON.parse(localStorage.getItem(optionCKey)));
   if(!Object.keys(copy.months).length)throw Error();
   state=copy;seedSpouseForecast(state);refreshSchoolEstimates(state);month=keys()[0];tab="Entries";
   if(update())notify("Budget copied","Option D saves its own copy.","success");
  }catch{notify("Budget copy failed","Try importing a Household Budget JSON backup.");}
  return;
 }
 if(a==="delete-month"&&m){
  const period=month,blocked=monthDeletionBlock(state,period);
  if(blocked){notify("Month cannot be deleted",blocked);return;}
  const previous=keys().at(-2),snapshot=JSON.stringify(state);
  let stored;try{stored=localStorage.getItem(key);}catch{}
  form("Delete "+monthName(period)+" plan",'<p>This removes only the unposted plan for <strong>'+esc(monthName(period))+'</strong>. '+esc(monthName(previous))+' and all earlier months remain unchanged. Recurring schedules are kept.</p>'+
   '<p>You can then use <strong>Plan '+esc(monthName(period))+'</strong> to create a fresh draft from your latest recurring plan. One-time entries are not copied.</p>'+
   '<p><button type="button" class="secondary" data-delete-month-backup>Download full backup first</button></p>'+
   '<label><input type="checkbox" name="confirmed" required> I saved the backup and want to delete this month’s plan.</label>',()=>{},"Delete month plan",null,"danger-button");
  const dialog=$("dialog"),node=dialog.querySelector('form'),submit=node.querySelector('[type="submit"]');submit.disabled=true;
  node.querySelector('[data-delete-month-backup]').onclick=()=>{download(snapshot,"application/json","household-budget-before-delete-"+period+".json");submit.disabled=false;};
  node.onsubmit=e=>{
   e.preventDefault();submit.disabled=true;
   try{
    if(JSON.stringify(state)!==snapshot||!shortfallDemo&&stored!==undefined&&localStorage.getItem(key)!==stored)throw Error('The budget changed while this dialog was open. Cancel and review the latest copy before deleting.');
    const before=state;state=deleteMonthPlan(state,period);
    if(!save()){state=before;throw Error('Could not save. The month has not been deleted. Download a backup and try again.');}
    month=previous;selected=[];tab="Entries";dialog.close();render();void sync?.reconcile();
    notify("Month plan deleted",monthName(previous)+" is unchanged. Choose Plan "+monthName(period)+" when you are ready.","success");
   }catch(error){$("form-error").textContent=error.message;submit.disabled=false;}
  };
  return;
 }
 if(a==="export-month"&&m){download(monthCsv(state,month,streamName),"text/csv;charset=utf-8","household-budget-"+month+".csv");return;}
 if(a==="import"){$("file").click();return;}
 if(a==="household-members"){
  form("Household members",'<fieldset class="form-section"><legend>Current members</legend><ul class="household-member-list">'+
   people().map(person=>'<li>'+esc(person)+'</li>').join("")+'</ul></fieldset>'+
   '<fieldset class="form-section"><legend>Add a household member</legend><div class="fields">'+input("Full name or nickname","member","","text",'maxlength="64" required')+
   '</div><p class="form-hint">Members are available in Received by, even before they have any income entries.</p></fieldset>',d=>{
   const name=d.get("member").trim();
   if(!name||people().some(person=>person.toLowerCase()===name.toLowerCase()))throw Error("Enter a new household member’s name.");
   (state.householdMembers??=[]).push(name);
  },"Add member");
  return;
 }
 if(a==="income-sources"){
  const archived=archivedSources(),available=streams();
  form("Manage income sources",
   '<fieldset class="form-section source-options"><legend>Available for new income</legend><p class="form-hint">Uncheck a source to hide it from new entries. Existing entries and schedules keep their source.</p>'+available.map(s=>
    '<label><input type="checkbox" name="activeSource" value="'+esc(s.id)+'"'+(archived.has(s.id)?"":" checked")+'><span>'+esc(s.name)+'</span></label>').join("")+'</fieldset>'+
   '<fieldset class="form-section"><legend>Add a source</legend><div class="fields">'+input("Source name (optional)","newSource","","text",'maxlength="64" placeholder="For example, royalties"')+'</div></fieldset>',
   d=>{
    const active=new Set(d.getAll("activeSource")),label=d.get("newSource").trim();
    if(label&&available.some(s=>s.name.toLowerCase()===label.toLowerCase()))throw Error("This source already exists. Check it above to make it available.");
    if(!active.size&&!label)throw Error("Keep at least one income source available.");
    if(label)(state.incomeStreams??=[]).push({id:"stream-"+id(),name:label});
    state.archivedIncomeSources=available.filter(s=>!active.has(s.id)).map(s=>s.id);
   },"Save changes");
  return;
 }
 if(a==="sample"){
  const demo=blank();tab=entryAnchor()?"Entries":"Overview";demo.initial={USD:1000,COP:900000};
  for(const k of ["2026-12","2027-01"])demo.months[k]={fx:4000,closed:null,allocations:[],rows:[]};
  const dec=demo.months["2026-12"];
  dec.rows.push({...row("2026-12",{name:"Sample rent",day:4,amount:850,kind:"expense"}),actual:850,actualDate:"2026-12-04",autopay:true},
   row("2026-12",{name:"Sample utilities",day:12,amount:80,kind:"expense"}),
   row("2026-12",{name:"Sample electricity",day:20,amount:125,kind:"expense",autopay:true}),
   {...row("2026-12",{name:"Sample internet",day:15,amount:95000,kind:"expense"}),cc:"COP",autopay:true},
   {...row("2026-12",{name:"Sample paycheck",day:23,amount:2250,kind:"income"}),incomeGroup:incomeGroups[0],incomeOwner:"Alex"},
   {...row("2026-12",{name:"Sample remittance",day:29,amount:250,kind:"transfer",received:1000000}),arrival:"2027-01-02",fee:4});
  demo.scenarios=[{name:"Sample offer",gross:72000,withhold:20,benefits:200,retirement:5}];state=demo;month=keys()[0];update();return;
 }
 if(a==="new"){
  const last=keys().at(-1);
  if(!last){form("Start a budget",'<div class="fields">'+input("Starting month","key",new Date().toISOString().slice(0,7),"month","required")+number("Opening USD","USD",null)+number("Opening COP","COP",null)+'</div>',d=>{
   const k=d.get("key");if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(k))throw Error("Choose a valid starting month.");
   state.initial={USD:n(d,"USD"),COP:n(d,"COP")};state.months[k]=draftMonth(state,k);month=k;
  },"Start budget");return;}
  const k=nextMonth(last), draft=draftFromLatestPlan(state,k), before=report(state)[last];
  const projectedIncome=draft.rows.filter(isIncome).sort(byPayday);
  const otherEntries=draft.rows.filter(r=>!isIncome(r));
  const incomeReview=projectedIncome.length?'<fieldset class="form-section paycheck-review"><legend>Projected income</legend>'+
   '<p class="form-hint">Review the planned amounts before creating the month. Edits apply to this month.</p>'+
   (projectedIncome.some(r=>estimatedPaycheck(r))?'<p class="form-hint">Marked amounts are estimates. School estimates reflect assumed paid workdays.</p>':"")+
   '<div class="fields">'+projectedIncome.map((r,i)=>
    number(esc(r.name+" · "+paydayLabel(r.due)+" · "+r.cc)+
     (estimatedPaycheck(r)?' <span class="estimate-marker">('+ (schoolEstimated(r)?'school estimate':'estimate') +')</span>':""),"planned-income-"+i,r.plan,'min="0"')).join("")+'</div></fieldset>':"";
  form("Create "+monthName(k),'<p>Opening USD '+cash(before.USD.ending,"USD")+' · Opening COP '+cash(before.COP.ending,"COP")+(state.months[last].closed?" · Confirmed":" · Provisional")+'</p><p>'+draft.rows.length+' scheduled entries and '+draft.allocations.length+' category budgets will carry forward.</p>'+
   '<p class="form-hint">Recurring expenses use the latest planned amounts and names from '+esc(monthName(last))+'. Cleared amounts, one-time entries and old weekly/monthly schedules absent from that plan are not copied. Review the draft below.</p>'+incomeReview+(otherEntries.length?table(["Date","Entry","Amount"],otherEntries.map(r=>tr([esc(r.due),esc(r.name),cash(r.plan,r.cc)])).join(""),"","Other scheduled entries"):""),
   d=>{
    projectedIncome.forEach((r,i)=>{
     const amount=n(d,"planned-income-"+i);
     if(amount!==r.plan&&estimatedPaycheck(r))r.note="";
     r.plan=amount;
    });
    state.months[k]=draft;month=k;tab="Overview";
   },"Create month");return;
 }
 if(a==="cards"){manageCards();return;}
 if(a==="cover-card"&&m&&!m.closed){
  const r=m.rows.find(row=>row.id===arg);
  if(r&&canCorrectCoverage(r))entry(r,"expense",false,true);
  return;
 }
 if(a==="record-card"){
  const r=Object.values(state.months).flatMap(m=>m.rows).find(r=>r.id===arg);
  if(!r?.cardPlan||r.cardPlan.posted)return;
  form("Record card payment",'<p>'+esc(r.cardPlan.name)+' · '+cash(r.cardPlan.charge,r.cc)+'</p>'+
   input("Date paid from cash","posted","","date",'required max="'+localDay()+'"'),d=>{
   const change={...r,cardPlan:{...r.cardPlan,posted:d.get("posted")}};
   validatePostingChange(state.months,r,change,localDay());
   r.cardPlan=change.cardPlan;
  },"Record payment");return;
 }
 if(a==="opening"){
  form("Starting cash",'<div class="fields">'+currencies.map(c=>number("Opening "+c,c,state.initial[c])).join("")+'</div>',d=>{state.initial={USD:n(d,"USD"),COP:n(d,"COP")};},"Save opening balances");return;
 }
 if(a==="fx"){form("Planning exchange rate",'<div class="fields">'+number("COP per USD","fx",m.fx,'min="0.0001"')+'</div>',d=>{m.fx=n(d,"fx");},"Save exchange rate");return;}
 if(a==="close"){
  const x=report(state)[month], earlier=keys().slice(0,keys().indexOf(month)).some(k=>!state.months[k].closed);
  if(earlier){notify("Earlier month is open","Close earlier months first so this opening balance is confirmed.");return;}
  const unresolved=reviewMonth(state,month);
  const review=unresolved.length?'<details class="close-review" open><summary>'+unresolved.length+' unresolved '+(unresolved.length===1?"movement":"movements")+'</summary>'+
   table(["Entry","Movement","Expected","Planned"],unresolved.map(leg=>tr([
    esc(leg.row.name),esc(leg.type)+(leg.type==="COP received"&&leg.row.actual!==null?" · In transit":leg.actual!==null?" · Check posted date":" · Pending"),
    esc(leg.due||"No date"),cash(leg.plan,leg.currency)
   ])).join(""),"","Unresolved movements")+'</details>':'<p>No unresolved movements found for this month.</p>';
  const difference=(amount,cc)=>amount===null||x[cc].cleared===null?null:
   Math.round((amount-x[cc].cleared)*(cc==="USD"?100:1))/(cc==="USD"?100:1);
  form("Close "+monthName(month),'<p>Compare cleared cash with your statement balances. The confirmed USD and COP balances become the next month’s openings.</p>'+
   table(["Currency","Opening","Cleared","Projected"],currencies.map(c=>tr([c,cash(x[c].opening,c),cash(x[c].cleared,c),cash(x[c].expected,c)])).join(""),"","Month balances")+
   '<div class="fields">'+currencies.map(c=>number("Confirmed "+c,c,null,"required")).join("")+'</div>'+
   '<p id="difference" role="status"></p>'+review+
   '<div class="fields close-note" hidden>'+input("Reason for differences or unavailable cleared balances","reason","","text",'maxlength="240"')+'</div>'+
   '<label><input type="checkbox" name="reviewed" required> I reviewed the balances and unresolved movements.</label>',
   d=>{
    const reason=d.get("reason").trim();
    const needsReason=currencies.some(c=>difference(n(d,c),c)!==0);
    if(needsReason&&!reason)throw Error("Enter a reason before confirming a difference or unavailable balance.");
    m.closed={USD:n(d,"USD"),COP:n(d,"COP")};
    if(needsReason)m.closingNote=[m.closingNote,reason].filter(Boolean).join("\n");
   },"Confirm closing");
  const dialog=$("dialog");
  const syncComparison=()=>{
   const amounts=currencies.map(c=>dialog.querySelector('[name="'+c+'"]').value);
   const differences=amounts.map((value,i)=>difference(value===""?null:Number(value),currencies[i]));
   $("difference").textContent=differences.map((delta,i)=>currencies[i]+' difference: '+(delta===null?"Unavailable":cash(delta,currencies[i]))).join(" · ");
   const needsReason=amounts.every(value=>value!=="")&&differences.some(delta=>delta!==0);
   dialog.querySelector(".close-note").hidden=!needsReason;
   dialog.querySelector('[name="reason"]').required=needsReason;
  };
  dialog.querySelectorAll('input[type="number"]').forEach(el=>el.oninput=syncComparison);
  syncComparison();return;
 }
 if(a==="reopen"){
  if(keys().some(k=>k>month&&state.months[k].closed)){notify("Later month is closed","Reopen later closed months first to keep the confirmed openings intact.");return;}
  form("Reopen "+monthName(month),"<p>Later open months will use the recalculated closing balance.</p>",()=>{m.closed=null;delete m.closingNote;},"Reopen month");return;
 }
 if(a==="income-schedule"&&m&&!m.closed){
  const person=people()[Number(arg)];
  const source=decodeURIComponent(side);
  if(!person||!streams().some(item=>item.id===source))return;
  const key=ruleId?decodeURIComponent(ruleId):null;
  const rule=key?incomeSchedules(person).find(([ruleKey,item])=>ruleKey===key&&incomeSource(item.template)===source)?.[1]:null;
  if(key&&!rule)return;
  const start=nextMonth(keys().at(-1));
  const label=streamName(source);
  const cadence=rule?.frequency??salaryCadence(source);
  const frequencies=schedules.slice(1);
  const upcomingDate=rule&&firstScheduledDate(rule,start);
  const schoolSource=source==="paycheck";
  const schoolPay=rule?.schoolPay??defaultSchoolPay;
  form((rule?"Edit":"Set up")+" schedule · "+esc(label),
   '<p>'+esc(person)+' · Applies to months you create from '+monthName(start)+' onward.</p>'+
   '<div class="fields">'+
   input("Payment name","paymentName",rule?.template.name??person+" · "+label,"text","required")+
   select("Repeats","frequency",["Choose a frequency",...frequencies],cadence==="Not set"?"Choose a frequency":cadence)+
   input("Next expected date","payday",upcomingDate||"","date",'required min="'+start+'-01"')+
   number("Full paycheck amount","amount",rule?.template.plan,'min="0"')+
   (schoolSource?'<label class="full"><span><input type="checkbox" name="useSchoolCalendar" '+(rule?.schoolPay?"checked":"")+'> Adjust biweekly estimates for Miami-Dade school closures</span></label>'+number("Days from pay-period end to payday","schoolLag",schoolPay.lagDays,'min="0" max="31" required')+
    '<label><span><input type="checkbox" name="paidPlanningDays" '+(schoolPay.paidPlanningDays?"checked":"")+'> Works on teacher planning days</span></label>':"")+
   select("Currency","currency",currencies,rule?.template.cc??"USD")+'</div>'+
   (schoolSource?'<p class="form-hint">Biweekly estimates use the <a href="https://pdfs.dadeschools.net/Bdarch/2025/Bd011525/agenda/d69.pdf#page=10" target="_blank" rel="noopener noreferrer">2026–27 Miami-Dade school calendar</a>. Confirm the pay-period timing and full paycheck against a pay stub.</p>':"")+
   (rule?.template.note===backupPaycheckEstimate?'<p class="form-hint">The prefilled amount was estimated from the last paycheck. Review it before saving.</p>':""),d=>{
    const name=d.get("paymentName").trim();
    const due=d.get("payday"),frequency=d.get("frequency"),cc=d.get("currency"),plan=n(d,"amount");
    if(!name)throw Error("Enter a payment name.");
    if(!frequencies.includes(frequency))throw Error("Choose how often this income repeats.");
    const template=rule?.template??row(due.slice(0,7),{kind:"income",name});
    const lagDays=n(d,"schoolLag");
    const useSchoolCalendar=schoolSource&&d.has("useSchoolCalendar");
    if(useSchoolCalendar&&(!Number.isInteger(lagDays)||lagDays<0||lagDays>31))throw Error("Enter a whole number of days from 0 to 31.");
    state.rules[key??id()]={frequency,anchor:due,day:+due.slice(8),from:start,
     schoolPay:useSchoolCalendar?{lagDays,paidPlanningDays:d.has("paidPlanningDays")}:undefined,
     template:{...template,name,cc,due,plan,incomeOwner:person,incomeGroup:source,note:""}};
    refreshSchoolEstimates(state);
   },"Save schedule");
  return;
 }
 if(a==="add"&&!m.closed){entry({},arg);return;}
 if(a==="schedule"&&m&&!m.closed){
  const r=m.rows.find(item=>item.id===arg);
  if(!r)return;
  const tx=r.kind==="transfer", repeat=repeatValue(r);
  const fields=[["due",tx?"Expected send date":"Due date"]];
  if(r.actual!==null||r.actualDate)fields.push(["actualDate",tx?"Posted send date":"Posted date"]);
  if(tx)fields.push(["arrival","Expected arrival"]);
  if(tx&&(r.receivedActual!==null||r.arrivalActual))fields.push(["arrivalActual","Posted arrival"]);
  form("Edit schedule",'<p><strong>'+esc(r.name)+'</strong></p><div class="fields">'+
   fields.map(([key,label])=>input(label,key,r[key],"date")).join("")+
   '<label>Repeats<select name="frequency">'+schedules.map(value=>'<option value="'+value+'"'+
   (value===repeat?' selected':'')+'>'+esc(repeatLabel(r,value))+'</option>').join("")+'</select></label></div>'+
   '<p class="form-hint">Date changes apply to this occurrence. Changing Repeats updates future occurrences using the due date shown here.</p>'+
   (!state.rules[r.rule]&&repeat!=="One time"?'<label><input type="checkbox" name="scheduleFuture"> Set up future occurrences</label>':""),d=>{
   const edited={...r};
   for(const [field] of fields)edited[field]=d.get(field)||"";
   if(edited.due&&edited.due.slice(0,7)!==month)throw Error("Use an expected date in the selected month.");
   validatePostingChange(state.months,r,edited,localDay());
   const frequency=d.get("frequency");
   if(frequency!==repeat||d.has("scheduleFuture"))updateRepeat(month,edited,frequency);
   Object.assign(r,edited);
   if(schoolEstimated(r))refreshSchoolEstimates(state);
  });
  return;
 }
 if(a==="note"&&m&&!m.closed){
  const r=m.rows.find(item=>item.id===arg);
  if(!r)return;
  form("Entry note",'<p><strong>'+esc(r.name)+'</strong></p>'+
   '<div class="actions note-format" role="group" aria-label="Note formatting">'+
   '<button type="button" data-format="bold"><strong>Bold</strong></button>'+
   '<button type="button" data-format="italic"><em>Italic</em></button>'+
   '<button type="button" data-format="bullets">Bullets</button></div>'+
   '<label for="entry-note">Note</label><textarea id="entry-note" name="memo" rows="6" maxlength="'+noteLimit+'">'+esc(r.memo??"")+'</textarea>'+
   '<div class="note-preview"><strong>Preview</strong><div data-note-preview></div></div>',data=>{
   const memo=data.get("memo").trim();
   if(memo.length>noteLimit)throw Error("Keep this note within "+noteLimit+" characters.");
   if(memo)r.memo=memo;
   else delete r.memo;
  });
  const dialog=$("dialog"), text=$("entry-note"), preview=dialog.querySelector("[data-note-preview]");
  const renderPreview=()=>{preview.innerHTML=text.value?renderEntryNote(text.value):'<span class="muted">No note yet</span>';};
  text.addEventListener("input",renderPreview);
  dialog.querySelectorAll("[data-format]").forEach(control=>{
   control.onclick=()=>{
    const selection=formatNoteSelection(text.value,text.selectionStart,text.selectionEnd,control.dataset.format);
    if(selection.value.length>noteLimit)return;
    text.value=selection.value;
    text.focus();
    text.setSelectionRange(selection.start,selection.end);
    renderPreview();
   };
  });
  renderPreview();
  text.focus();
  return;
 }
 if(a==="edit"&&!m.closed){const r=m.rows.find(r=>r.id===arg);if(r)entry(r,r.kind);return;}
 if(a==="remove-allocation"&&!m.closed){
  const allocation=m.allocations[arg];
  if(!allocation)return;
  form("Remove category budget",'<p>Remove the '+esc(allocation.name)+' budget for '+monthName(month)+'?</p>',
   ()=>{m.allocations.splice(+arg,1);},"Remove category budget",null,"danger-button");
  return;
 }
 if(a==="allocation"&&!m.closed){
  const old=m.allocations[arg]??{};
  form("Category budget",'<div class="fields">'+input("Category name","name",old.name,"text","required")+
   select("Currency","cc",currencies,old.cc)+number("Amount set aside","amount",old.amount,'min="0" required')+
   '<label class="full"><span><input type="checkbox" name="roll" '+(old.roll?"checked":"")+'> Carry unused or overspent budget forward</span></label>'+
   '</div>',d=>{
   const name=d.get("name").trim(),cc=d.get("cc");
   if(!name||m.allocations.some((x,i)=>i!==+arg&&x.cc===cc&&x.name===name))throw Error("Enter a unique category name for this currency.");
   const item={name,cc,amount:n(d,"amount"),roll:d.has("roll")};
   if(arg===undefined)m.allocations.push(item);else m.allocations[+arg]=item;
  },"Save category budget");return;
 }
 if(a==="scenario"){
  const s=state.scenarios[arg]??{};
  form("Income scenario",'<div class="fields">'+input("Scenario name","name",s.name,"text","required")+
   number("Annual gross USD","gross",s.gross,'min="0"')+number("Withholding %","withhold",s.withhold,'min="0" max="100"')+
   number("Monthly benefits USD","benefits",s.benefits,'min="0"')+number("Retirement %","retirement",s.retirement,'min="0" max="100"')+'</div>',d=>{
   const item={name:d.get("name"),gross:n(d,"gross"),withhold:n(d,"withhold"),benefits:n(d,"benefits"),retirement:n(d,"retirement")};
   if(arg===undefined)state.scenarios.push(item);else state.scenarios[+arg]=item;
  },"Save income scenario");return;
 }
 if(a==="apply"&&!m.closed){
  const s=state.scenarios[+arg],net=netEstimate(s), targets=m.rows.filter(r=>selected.includes(r.id)&&r.kind==="income"&&incomeSource(r)==="paycheck"&&r.cc==="USD"&&r.actual===null);
  form("Replace selected planned income",'<p>'+esc(s.name)+' will allocate '+cash(net,"USD")+' across '+targets.length+' selected rows. Cleared income and later months remain as entered.</p><ul>'+
  targets.map(r=>'<li>'+esc(r.name)+' · '+cash(r.plan,"USD")+'</li>').join("")+'</ul>',
  ()=>{applyScenario(state,month,selected,net);},"Apply to forecast");
 }
}
document.addEventListener("click",e=>{
 const incomeToggle=e.target.closest("#household-income-toggle");
 if(incomeToggle){
  if(incomeExpanded){
   closeIncomePanel($("household-income-panel"));
  }else{
   incomeExpanded=true;
   transitionSidebar('income',()=>{
    positionIncomePanel();
    $("household-income-toggle").focus({preventScroll:true});
   });
  }
  return;
 }
 const details=e.target.closest(".agenda-details");
 if(details){
  const expanded=details.closest(".timeline-row").toggleAttribute("data-agenda-expanded");
  details.setAttribute("aria-expanded",String(expanded));
  return;
 }
 const reviewPlan=e.target.closest("button[data-review-plan]");
 if(reviewPlan){
  tab="Entries";
  render();
  document.querySelector("[data-open-planner]")?.click();
  return;
 }
 const overviewLink=e.target.closest("[data-overview-entry]");
 if(overviewLink&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){
  e.preventDefault();
  tab="Entries";
  const clearedView=overviewLink.dataset.overviewRow&&(entryQuery||filterCount(tableFilters)||tableSort!=="date-asc");
  if(overviewLink.dataset.overviewRow){entryQuery="";tableFilters=emptyFilters();tableSort="date-asc";}
  history.replaceState(null,"",location.pathname+location.search+overviewLink.hash);
  render();
  const section=$(overviewLink.hash.slice(1))?.closest(".entry-group");
  const entry=overviewLink.dataset.overviewRow&&Array.from(section?.querySelectorAll("[data-entry-row]")??[])
   .find(row=>row.dataset.entryRow===overviewLink.dataset.overviewRow&&!row.hidden);
  const target=entry||$(overviewLink.hash.slice(1))||$("cash-flow-timeline");
  arriveAt(target,{block:entry?"center":"start"});
  if(clearedView)notify("Transaction revealed","Search, filters and sorting were reset to show the source entry.","success");
  if(overviewLink.hasAttribute("data-review-plan"))document.querySelector("[data-open-planner]")?.click();
  return;
 }
 const payday=e.target.closest(".payday-jump");
 if(payday&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.defaultPrevented){
  e.preventDefault();
  cancelIncomeExit();
  incomeExpanded=true;
  if(tab!=="Entries"){
   tab="Entries";
   render();
  }else positionIncomePanel();
  const matches=[...document.querySelectorAll("#household-income-panel .income-entry[data-income-date]")];
  const target=$(payday.hash.slice(1))??matches.find(row=>row.dataset.incomeDate===payday.dataset.paydayDate);
  for(const row of matches){
   const sameDay=row.dataset.incomeDate===payday.dataset.paydayDate;
   row.removeAttribute("data-payday-match");
   if(sameDay||row===target)row.closest(".income-group").open=true;
  }
  arriveAt(target??$("household-income-panel"),{block:"center",companions:matches.filter(row=>row.dataset.incomeDate===payday.dataset.paydayDate)});
  history.replaceState(null,"",location.pathname+location.search+payday.hash);
  return;
 }
 const todayJump=e.target.closest("[data-jump-today]");
 if(todayJump&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.defaultPrevented){
  if(entryQuery||filterCount(tableFilters)||tableSort!=="date-asc"){
   entryQuery="";tableFilters=emptyFilters();tableSort="date-asc";render();
   notify("Today revealed","Search, filters and sorting were reset to show today in date order.","success");
  }
  const target=$(todayJump.hash.slice(1));
  if(target){
   e.preventDefault();
   arriveAt(target);
   history.replaceState(null,"",location.pathname+location.search+todayJump.hash);
  }
  return;
 }
 const jump=e.target.closest(".entry-jump-links a, .mobile-timeline-jump, .timeline-row a[href=\"#expenses-remittances\"]");
 if(jump&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.defaultPrevented){
  const destination=jump.hash.slice(1).replace("expenses-","");
  const reveal=!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&tableFilters.scope!=="all"&&tableFilters.scope!==destination;
  if(reveal&&["usd","cop","remittances"].includes(destination)){
   e.preventDefault();tableFilters.scope=destination;render();
   notify("Section revealed","The section filter changed. Other filters remain active.","success");
  }
  const heading=$(jump.hash.slice(1));
  if(heading){e.preventDefault();arriveAt(heading);history.replaceState(null,"",location.pathname+location.search+jump.hash);}
  return;
 }
 const b=e.target.closest("button");if(!b)return;
 if(b.hasAttribute("data-stream-edit")){editStream(b);return;}
 if(b.hasAttribute("data-income-person")){entry({incomeOwner:b.dataset.incomePerson},"income");return;}
 if(b.dataset.inline){editCell(b);return;}
 if(b.dataset.action){
  const menu=b.closest(".month-actions-menu,.income-settings,.budget-settings");
  if(menu){menu.open=false;menu.querySelector("summary").focus({preventScroll:true});}
  action(b.dataset.action);
 }
 if(b.dataset.month){
  const step=b.dataset.step;
  const resetDates=Boolean(tableFilters.from||tableFilters.through||tableFilters.undated);
  month=b.dataset.month;selected=[];render();
  if(resetDates)notify("Date filters reset","The date criteria were cleared for the selected month. Other filters remain active.","success");
  const target=step?$("months").querySelector('[data-step="'+step+'"]:not(:disabled)'):null;
  (target??$("month-picker-trigger"))?.focus({preventScroll:true});
 }
 if(b.dataset.tab){
  tab=b.dataset.tab;
  if(tab!=="Entries"&&entryAnchor())history.replaceState(null,"",location.pathname+location.search);
  render();
  document.querySelector('[data-tab="'+tab+'"]')?.focus({preventScroll:true});
 }
});
document.addEventListener("toggle",e=>{
 if(!(e.target instanceof HTMLDetailsElement)||!e.target.isConnected||!e.target.hasAttribute("data-income-group"))return;
 const person=e.target.dataset.incomeGroup;
 if(e.target.open)collapsedIncome.delete(person);
 else collapsedIncome.add(person);
},true);
document.addEventListener("change",e=>{
 if(e.target.id==="table-density"){
  tableDensity=e.target.value;
  try{localStorage.setItem("household-option-f-table-density",tableDensity);}catch{}
  e.target.closest(".expenses-panel").dataset.density=tableDensity.toLowerCase();
  return;
 }
 if(e.target.id==="month-picker-year"){
  $("month-picker-grid").innerHTML=monthChoices(keys(),e.target.value);
  return;
 }
 const id=e.target.dataset.choose;if(!id)return;
 selected=e.target.checked?[...selected,id]:selected.filter(x=>x!==id);render();
});
document.addEventListener("click",e=>{
 for(const menu of document.querySelectorAll(".month-toolbar details[open],.income-settings[open],.budget-settings[open]"))if(!menu.contains(e.target))menu.open=false;
});
document.addEventListener("keydown",e=>{
 const menu=e.target.closest(".month-toolbar details[open],.income-settings[open],.budget-settings[open]");
 if(e.key==="Escape"&&menu){e.preventDefault();menu.open=false;menu.querySelector("summary").focus();}
});
for(const [id,run] of [["import",()=>$("file").click()],["export",downloadBudget]]){
 $(id).onclick=()=>{
  const settings=$(id).closest("details");
  settings.open=false;
  settings.querySelector("summary").focus({preventScroll:true});
  run();
 };
}
$("file").onchange=async e=>{
 const f=e.target.files[0];e.target.value="";if(!f)return;
 try{const next=restore(JSON.parse(await f.text()));
  const applyBackup=()=>{
   state=next;seedSpouseForecast(state);refreshSchoolEstimates(state);month=keys()[0];tab="Overview";selected=[];
   if(update())notify("Backup imported","Your budget is ready to use.","success");
   return false;
  };
  if(keys().length){
   form("Restore budget from backup",'<p>This replaces the budget on this device. Download a full backup first if you want to keep a copy of the current budget.</p>',applyBackup,"Replace budget",null,"danger-button");
  }else applyBackup();
 }catch{notify("Backup could not be read","Choose a Household Budget JSON export.");}
};
function download(content,type,filename){
 const link=document.createElement("a");
 link.href=URL.createObjectURL(new Blob([content],{type}));
 link.download=filename;
 link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function downloadBudget(){download(JSON.stringify(state,null,2),"application/json","household-budget-private.json");}
const entryHint=$("entry-tooltip");
let helpAnchor=null, helpTimer, helpPinned=false, dismissedAnchor=null;
function closeEntryHelp(){
 clearTimeout(helpTimer);
 helpAnchor?.removeAttribute("aria-describedby");
 helpAnchor=null;
 helpPinned=false;
 if(entryHint.matches(":popover-open"))entryHint.hidePopover();
}
function positionEntryHelp(){
 if(!helpAnchor?.isConnected){closeEntryHelp();return;}
 const anchor=helpAnchor.getBoundingClientRect();
 const region=helpAnchor.closest(".scroll")?.getBoundingClientRect();
 if(anchor.bottom<=0||anchor.top>=innerHeight||
    (region&&(anchor.right<=region.left||anchor.left>=region.right))){closeEntryHelp();return;}
 positionTooltip(entryHint,helpAnchor);
}
function showEntryHelp(button,pinned=false){
 clearTimeout(helpTimer);
 if(helpAnchor!==button)closeEntryHelp();
 helpAnchor=button;
 helpPinned=helpPinned||pinned;
 const typeHelp=button.dataset.entryHelpKind==="types";
 entryHint.classList.toggle("type-help-key",typeHelp);
 entryHint.classList.toggle("illustrated-help",!typeHelp);
 if(typeHelp){
  const entries=[
   ["income","Income","Money received, such as salary or other household income."],
   ["expense","Expense","Money spent. Card purchases appear as expenses; cash changes when the payment leaves cash."],
   ["remittance","Remittance","Money moved between USD and COP. Principal changes currency balances; transfer fees count as expenses."]
  ];
  entryHint.innerHTML='<strong>Entry types</strong><ul>'+entries.map(([kind,label,description])=>'<li>'+movement(kind,label,false)+'<p>'+description+'</p></li>').join('')+'</ul>';
 }else entryHint.innerHTML=illustratedHelp(button.getAttribute("aria-label").replace(/^About /,""),button.dataset.entryHelp);
 button.setAttribute("aria-describedby",entryHint.id);
 if(!entryHint.matches(":popover-open"))entryHint.showPopover();
 positionEntryHelp();
}
function deferEntryHelpClose(){
 clearTimeout(helpTimer);
 if(!helpPinned&&document.activeElement!==helpAnchor)helpTimer=setTimeout(closeEntryHelp,150);
}
document.addEventListener("pointerover",e=>{
 const button=e.target.closest(".entry-help");
 if(button&&e.pointerType!=="touch"&&!button.contains(e.relatedTarget)){
  if(dismissedAnchor!==button)showEntryHelp(button);
 }
});
document.addEventListener("pointerout",e=>{
 const button=e.target.closest(".entry-help");
 if(button&&!button.contains(e.relatedTarget)){
  if(dismissedAnchor===button)dismissedAnchor=null;
  if(button===helpAnchor)deferEntryHelpClose();
 }
});
entryHint.addEventListener("pointerenter",()=>clearTimeout(helpTimer));
entryHint.addEventListener("pointerleave",deferEntryHelpClose);
document.addEventListener("focusin",e=>{
 if(dismissedAnchor!==e.target)dismissedAnchor=null;
 if(e.target.matches(".entry-help")&&dismissedAnchor!==e.target)showEntryHelp(e.target);
});
document.addEventListener("focusout",e=>{
 if(e.target===dismissedAnchor)dismissedAnchor=null;
 if(e.target===helpAnchor)closeEntryHelp();
});
document.addEventListener("click",e=>{
 const button=e.target.closest(".entry-help");
 if(button){
  if(helpAnchor===button&&helpPinned){dismissedAnchor=button;closeEntryHelp();}
  else{dismissedAnchor=null;showEntryHelp(button,true);}
 }else if(!entryHint.contains(e.target))closeEntryHelp();
});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&helpAnchor){dismissedAnchor=helpAnchor;closeEntryHelp();}
});
addEventListener("resize",()=>{if(helpAnchor)positionEntryHelp();});
addEventListener("scroll",()=>{if(helpAnchor)positionEntryHelp();},true);

mountActionTooltips();
if(shortfallDemo){
 $("shortfall-demo").hidden=false;
 action("sample");
}else {
 render();
 setupSync();
}
function refreshVisibleView(){
 if(document.hidden)return;
 if(localDay()!==renderedDay&&!document.querySelector("dialog[open], .inline-editor"))render();
 else {refreshReferenceRate();refreshPostingTrm();}
}
setInterval(refreshVisibleView,60*1000);
document.addEventListener("visibilitychange",refreshVisibleView);
if(entryAnchor())requestAnimationFrame(()=>{
 const target=$(entryAnchor());
 if(target?.matches('.income-entry')){target.closest('.income-group').open=true;positionIncomePanel();}
 arriveAt(target,{block:target?.matches('.income-entry')?'center':'start'});
});

observeControls();

mountBackToTop();

mountBudgetPeriod();
