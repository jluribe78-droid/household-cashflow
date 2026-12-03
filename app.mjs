import {calculate,empty,addMonth,nextMonth,netEstimate,valid} from "./model.mjs";
const storage="household-cash-flow-v1";
const $=id=>document.getElementById(id);
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=(n,cc)=>n===null?"—":new Intl.NumberFormat("en-US",{style:"currency",currency:cc,currencyDisplay:"code",maximumFractionDigits:cc==="USD"?2:0,minimumFractionDigits:cc==="USD"?2:0}).format(n);
const label=k=>new Date(k+"-15T12:00:00").toLocaleDateString("en-US",{month:"long",year:"numeric"});
let state=empty(), month, filter="All", scenarioOpen=false;
try{const d=JSON.parse(localStorage.getItem(storage));if(valid(d))state=d;}catch{}
month=Object.keys(state.months).sort()[0];
function notice(s){$("notice").textContent=s;}
function save(){try{localStorage.setItem(storage,JSON.stringify(state));notice("Saved in this browser.");}catch{notice("Browser storage unavailable. Export a backup to keep these edits.");}}
const number=e=>e.value===""?null:e.valueAsNumber;
const input=(attr,value,extra="")=>'<input '+attr+' value="'+esc(value)+'" '+extra+'>';
const numeric=(attr,value,step="0.01")=>input('type="number" step="'+step+'" '+attr,value);
function render(totalsOnly=false){
 const keys=Object.keys(state.months).sort();
 if(!totalsOnly)$("months").innerHTML=keys.map(k=>'<button aria-pressed="'+(k===month)+'" data-month="'+k+'">'+label(k)+'</button>').join("")+'<button id="new" class="primary">'+(keys.length?"Add "+label(nextMonth(keys.at(-1))):"Start a month")+'</button>';
 if(!month){$("view").innerHTML='<h1>Monthly cash flow</h1><section><h2>Set up your household</h2><p>Import your private Google Sheet snapshot as a backup, or start a blank month.</p></section>';return;}
 const m=state.months[month], v=calculate(state)[month], first=month===keys[0];
 const cards=["USD","COP"].map(cc=>{const t=v.totals[cc];return '<section><h2>'+(cc==="USD"?"United States · USD":"Colombia · COP")+'</h2><div class="cards">'+[["Opening",v.opening[cc]],["Income",t.income],["Expenses",t.expense],["Surplus / deficit",t.net],["Net transfers",t.transfer],["Projected closing",v.ending[cc]]].map(([k,n])=>'<div class="card"><small>'+k+'</small><strong class="'+(n<0?"negative":"")+'">'+money(n,cc)+'</strong></div>').join("")+'</div>'+(t.missing?'<small>'+t.missing+' amount(s) missing. Totals reflect known entries.</small>':"")+'</section>';}).join("");
 const rowHTML=m.rows.map((r,i)=>{
 if(filter!=="All"&&r.kind!=="transfer"&&r.cc!==filter)return "";
 const attrs=f=>'data-row="'+i+'" data-field="'+f+'" aria-label="'+f+' for '+esc(r.name)+'"';
 const opts=(items,v)=>items.map(x=>'<option '+(x===v?"selected":"")+'>'+esc(x)+'</option>').join("");
 return '<tr><td>'+input(attrs("name"),r.name)+(r.source?'<small>Source '+esc(r.source)+'</small>':'')+'</td><td>'+({income:"Income",expense:"Expense",transfer:"USD to COP"}[r.kind])+'</td><td>'+esc(r.cc)+'</td><td>'+numeric(attrs("amount"),r.amount,r.cc==="USD"?"0.01":"1")+(r.kind==="transfer"?'<small>'+(r.source?'COP received (source-rate estimate)':'COP received')+'</small>'+numeric(attrs("received"),r.received,"1"):"")+'</td><td>'+input(attrs("day"),r.day)+'<small>Week '+esc(r.week??"—")+'</small></td><td><select '+attrs("status")+'>'+opts(["Cleared","Source plan","Source blank","Estimate","Missing"],r.status)+'</select></td><td><input type="checkbox" '+attrs("repeat")+(r.repeat?" checked":"")+(r.kind!=="expense"?" disabled":"")+'></td><td><button data-remove="'+i+'" aria-label="Remove '+esc(r.name)+'">Remove</button></td></tr>';
 }).join("");
 const fx=m.fx>0?v.totals.USD.net+v.totals.COP.net/m.fx:null;
 const scenarioRows=state.scenarios.map((s,i)=>'<tr><td>'+input('aria-label="Scenario name" data-scenario="'+i+'" data-key="name"',s.name)+'</td>'+["gross","withhold","benefits","retirement"].map(k=>'<td>'+numeric('aria-label="'+k+'" data-scenario="'+i+'" data-key="'+k+'"',s[k])+'</td>').join("")+'<td>'+money(netEstimate(s),"USD")+'</td><td><button data-use="'+i+'" '+(netEstimate(s)===null?"disabled":"")+'>Add to month</button></td></tr>').join("");
 const markup='<h1>'+label(month)+'</h1><p class="muted">'+(first?"Enter starting balances to establish the rollover.":"Opening balances use the previous month’s projected closing in each currency.")+'</p><div class="controls">'+(first?["USD","COP"].map(cc=>'<label>Opening '+cc+numeric('data-opening="'+cc+'"',state.initial[cc])+'</label>').join(""):"")+'<label>COP per USD'+numeric('data-fx aria-label="COP per USD"',m.fx)+'</label></div><div id="month-totals">'+cards+'<p>Household surplus / deficit in USD equivalent: <strong>'+money(fx,"USD")+'</strong>. Transfers excluded.'+(v.totals.USD.missing||v.totals.COP.missing?" Based on known entries.":"")+'</p>'+(m.sourceEnd!==null&&m.sourceEnd!==undefined?'<small>Original sheet USD closing snapshot: '+money(m.sourceEnd,"USD")+'</small>':"")+
 '</div><section><h2>Monthly entries</h2><div class="controls">'+["All","USD","COP"].map(c=>'<button data-filter="'+c+'" aria-pressed="'+(c===filter)+'">'+c+'</button>').join("")+'<select id="row-type" aria-label="Entry type"><option value="expense:USD">USD expense</option><option value="income:USD">USD income</option><option value="expense:COP">COP expense</option><option value="income:COP">COP income</option><option value="transfer:USD">USD to COP transfer</option></select><button id="add-row" class="primary">Add entry</button></div><p class="muted">Cleared and planned amounts both feed projections. Due markers are carried over from your sheet. Check Repeat to copy an expense into next month.</p><div class="scroll"><table><thead><tr>'+["Item","Type","Currency","Amount","Due","Status","Repeat",""].map(h=>'<th scope="col">'+h+'</th>').join("")+'</tr></thead><tbody>'+rowHTML+'</tbody></table></div></section>'+
 '<section><details '+(scenarioOpen?"open":"")+' id="scenarios"><summary>Income scenarios</summary><p class="muted">Enter an effective withholding rate and optional payroll deductions. Add the estimate to a month only after reviewing existing paycheck rows.</p><div class="scroll"><table><thead><tr>'+["Scenario","Annual gross USD","Withholding %","Benefits USD/month","Retirement %","Estimated net/month",""].map(h=>'<th scope="col">'+h+'</th>').join("")+'</tr></thead><tbody>'+scenarioRows+'</tbody></table></div><button id="add-scenario">Add scenario</button></details></section>';
 if(!totalsOnly){$("view").innerHTML=markup;return;}
 const template=document.createElement("template");
 template.innerHTML=markup;
 for(const id of ["month-totals"]){$(id).replaceWith(template.content.querySelector("#"+id));}
 $("view").querySelectorAll("[data-use]").forEach((button,i)=>{
  const updated=template.content.querySelector('[data-use="'+i+'"]');
  button.disabled=updated.disabled;
  button.parentElement.previousElementSibling.textContent=updated.parentElement.previousElementSibling.textContent;
 });
}
document.addEventListener("toggle",e=>{if(e.target.id==="scenarios"&&e.target.isConnected)scenarioOpen=e.target.open;},true);
document.addEventListener("change",e=>{
 const t=e.target, d=t.dataset;
 if(t.id==="file")return;
 if(d.row!==undefined){const r=state.months[month].rows[d.row];r[d.field]=t.type==="checkbox"?t.checked:t.type==="number"?number(t):t.value;}
 else if(d.opening)state.initial[d.opening]=number(t);
 else if(d.fx!==undefined)state.months[month].fx=number(t);
 else if(d.scenario!==undefined)state.scenarios[d.scenario][d.key]=t.type==="number"?number(t):t.value;
 else return;
 save();render(true);
});
document.addEventListener("click",e=>{
 const t=e.target.closest("button");if(!t)return;const d=t.dataset;const m=state.months[month];
 if(d.month){month=d.month;render();return;}
 if(d.filter){filter=d.filter;render();return;}
 if(t.id==="import"){$("file").click();return;}
 if(t.id==="export"){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));a.download="household-cash-flow-private.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return;}
 if(t.id==="new"){const last=Object.keys(state.months).sort().at(-1);const k=last?nextMonth(last):prompt("Starting month (YYYY-MM)","2026-12");if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(k??""))return;addMonth(state,k,last);month=k;}
 else if(t.id==="add-row"){const [kind,cc]=$("row-type").value.split(":");m.rows.push({kind,cc,name:"New entry",amount:null,received:null,day:"",status:"Estimate",repeat:false});filter="All";}
 else if(d.remove!==undefined){if(!confirm("Remove "+m.rows[d.remove].name+"?"))return;m.rows.splice(d.remove,1);}
 else if(t.id==="add-scenario"){state.scenarios.push({name:"New scenario",gross:null,withhold:null,benefits:0,retirement:0});}
 else if(d.use!==undefined){const s=state.scenarios[d.use];if(!confirm("Add this estimate as an additional income entry? Review other paycheck rows to avoid double counting."))return;m.rows.push({kind:"income",cc:"USD",name:s.name+" estimated monthly take-home",amount:Math.round(netEstimate(s)*100)/100,received:null,day:"",status:"Estimate",repeat:false});}
 else return;
 save();render();
 if(t.id==="add-row")$("view").querySelector('[data-row="'+(m.rows.length-1)+'"][data-field="name"]')?.focus();
});
$("file").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{const candidate=JSON.parse(await f.text());if(!valid(candidate))throw Error();if(Object.keys(state.months).length&&!confirm("Replace the current budget? Export it first if you need a copy."))return;state=candidate;month=Object.keys(state.months).sort()[0];save();render();}catch{notice("This file is not a valid household cash-flow backup.");}});
render();
