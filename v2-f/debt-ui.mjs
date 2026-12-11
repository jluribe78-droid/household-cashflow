import {icon} from "./icons.mjs?release=1.6.0";
import {contextualIcon} from "./action-controls.mjs?release=1.6.0";
import { debtSummary, recordBalance, validateDebt, parseDebtSnapshot, mergeDebtSnapshot } from './debt-model.mjs?release=1.6.0';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;', '"':'&quot;',"'":'&#39;'}[c]));
const money=(value,currency)=>value===null?'Unknown':new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'narrowSymbol',maximumFractionDigits:currency==='COP'?0:2}).format(value)+' '+currency;
const field=(label,name,value,type='text',attrs='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
const numeric=(label,name,value,attrs='')=>field(label,name,value,'number','step="any" '+attrs);
const choice=(label,name,values,value)=>'<label>'+label+'<select name="'+name+'">'+values.map(option=>'<option'+(value===option?' selected':'')+'>'+esc(option)+'</option>').join('')+'</select></label>';
const action=(label,value,cls='tertiary ledger-quiet')=>'<button type="button" class="'+cls+'" data-debt-action="'+esc(value)+'">'+(value==='add'?icon('add'):'')+esc(label)+'</button>';
const num=(data,key)=>data.get(key)===''?null:Number(data.get(key));
export function createDebtTracker({budget,form,notify,today,activity,dismissTooltip}){
 let query='',currency='all',showArchived=false,sort='balance',pending;
 const all=()=>budget().debtAccounts??[];
 const age=account=>Math.floor((Date.parse(today())-Date.parse(account.asOf))/86400000);
 const status=account=>account.archived?'Archived':account.balance===0?'Paid off':age(account)>30?'Needs update':account.balance===null?'Balance missing':'Manual';
 const markup=()=>{
  const summary=debtSummary(all());
  const matches=all().filter(a=>(showArchived||!a.archived)&&(currency==='all'||a.currency===currency)&&
   query.toLowerCase().trim().split(/\s+/).every(term=>(a.name+' '+a.type+' '+a.note+' '+a.paymentMethod).toLowerCase().includes(term)));
  matches.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):sort==='updated'?a.asOf.localeCompare(b.asOf):sort==='apr'?(b.apr??-1)-(a.apr??-1):
   a.currency.localeCompare(b.currency)||(b.balance??-1)-(a.balance??-1));
  const stale=all().filter(a=>!a.archived&&age(a)>30).length;
  const cards=['USD','COP'].map(cc=>'<article class="card"><h3>'+cc+' debt</h3><p class="debt-metric">'+money(summary[cc].balance,cc)+'</p><small>'+summary[cc].count+' accounts'+(summary[cc].unknown?' · '+summary[cc].unknown+' balances missing':'')+'</small></article>').join('');
  const minimum=['USD','COP'].filter(cc=>summary[cc].minimum||summary[cc].minimumUnknown).map(cc=>'<span>'+money(summary[cc].minimum,cc)+(summary[cc].minimumUnknown?' + unknown amounts':'')+'</span>').join('');
  const rows=matches.map(a=>{
   const utilization=a.limit>0&&a.balance!==null?Math.max(0,a.balance)/a.limit*100:null;
   const history=a.history.map(point=>'<li><time>'+esc(point.date)+'</time><span>'+money(point.balance,a.currency)+'</span><small>'+point.source+'</small></li>').join('');
   return '<tr><td data-label="Account"><strong>'+esc(a.name)+'</strong><small>'+esc(a.type)+' · '+a.currency+'</small><span class="entry-status '+(a.balance===0?'is-cleared':age(a)>30?'is-review':'is-pending')+'">'+status(a)+'</span>'+
    '<details class="debt-details"><summary>Details &amp; balance history</summary><p>'+esc(a.note||'No notes.')+'</p>'+
    (a.paymentMethod?'<p>Linked payment method: '+esc(a.paymentMethod)+'</p>':'')+
    '<p>Manual balance snapshots. Updates do not create cash-flow transactions.</p><ul class="debt-history">'+history+'</ul></details></td>'+
    '<td data-label="Balance">'+money(a.balance,a.currency)+(utilization!==null?'<small>'+utilization.toFixed(1)+'% of '+money(a.limit,a.currency)+' limit</small>':'')+'</td>'+
    '<td data-label="APR">'+(a.apr===null?'Not set':a.apr.toFixed(2)+'%')+'</td><td data-label="Minimum">'+money(a.minimum,a.minimumCurrency)+(a.minimumEstimated?'<small>Approximate</small>':'')+'</td>'+
    '<td data-label="Due date">'+esc(a.dueDate||'Not set')+'</td><td data-label="Balance as of"><time>'+a.asOf+'</time></td><td data-label="Actions"><div class="debt-row-actions">'+
    action('Update balance','balance:'+a.id)+contextualIcon('edit:'+a.id,'Edit account',a.name,'edit','data-debt-action')+(a.paymentMethod?action('View activity','activity:'+a.id):'')+action(a.archived?'Restore account':'Archive account','archive:'+a.id)+'</div></td></tr>';
  }).join('');
  return '<section class="debt-tracker" id="debt-tracker"><div class="split-head"><div><h2>Credit &amp; debt</h2><p class="muted">Your manually updated account balances, separate from cash available to spend.</p></div><div class="actions">'+action('Add debt account','add','primary')+action('Import debt snapshot','import','secondary')+'</div></div><input type="file" id="debt-snapshot-file" accept=".json,application/json" hidden>'+
   '<div class="debt-summary">'+cards+'<article class="card"><h3>Monthly minimums</h3><p class="debt-minima">'+(minimum||'Not set')+'</p><small>Shown in each payment’s currency. Estimates are labeled.</small></article></div>'+
   (stale?'<p class="debt-update-notice"><strong>'+stale+' accounts need a balance update.</strong> Imported snapshots retain their original date. Confirm amounts against your latest statements.</p>':'')+
   '<div class="debt-tools"><label>Search accounts<input type="search" id="debt-search" value="'+esc(query)+'" placeholder="Account name or notes"></label><label>Currency<select id="debt-currency"><option value="all">All currencies</option><option value="USD"'+(currency==='USD'?' selected':'')+'>USD</option><option value="COP"'+(currency==='COP'?' selected':'')+'>COP</option></select></label><label>Sort<select id="debt-sort">'+Object.entries({balance:'Balance within currency',name:'Account A–Z',apr:'APR · highest first',updated:'Oldest update first'}).map(([value,label])=>'<option value="'+value+'"'+(sort===value?' selected':'')+'>'+label+'</option>').join('')+'</select></label><label class="debt-archive-choice"><input id="debt-archived" type="checkbox"'+(showArchived?' checked':'')+'>Include archived</label></div>'+
   '<p class="muted" role="status">'+matches.length+' accounts shown. Totals cover all unarchived accounts.</p>'+
   (rows?'<div class="scroll" role="region" tabindex="0" aria-label="Credit and debt accounts"><table class="debt-table"><thead><tr>'+['Account','Balance','APR','Minimum','Due date','Balance as of','Actions'].map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>':
    '<div class="table-empty-state"><h3>'+(!all().length?'Add your first debt account':'No accounts match this view')+'</h3><p>'+(!all().length?'Enter an account manually or import a private debt snapshot.':'Broaden your search or reset the account view.')+'</p>'+(!all().length?action('Add debt account','add','primary'):action('Reset view','reset'))+'</div>')+'</section>';
 };
 const refresh=()=>{dismissTooltip();const host=document.querySelector('#debt-tracker');host.outerHTML=markup();mount();};
 const edit=account=>{
  const a=account??{id:crypto.randomUUID(),name:'',currency:'USD',type:'Credit card',balance:null,minimum:null,minimumCurrency:'USD',apr:null,limit:null,asOf:today(),dueDate:'',note:'',paymentMethod:'',archived:false,minimumEstimated:false,sourceKey:'',history:[]};
  const paymentMethods=[...new Set([...(budget().cards??[]),...(budget().colombiaCards??[]),...(budget().colombiaCreditLines??[]),...(a.paymentMethod?[a.paymentMethod]:[])])];
  form(account?'Edit debt account':'Add debt account','<div class="fields">'+field('Account name','name',a.name,'text','required maxlength="160" autocomplete="off"')+choice('Account type','type',['Credit card','Personal loan','Credit line','Mortgage','Other'],a.type)+(account?'<label>Balance currency<input value="'+a.currency+'" readonly><input type="hidden" name="currency" value="'+a.currency+'"></label>':choice('Balance currency','currency',['USD','COP'],a.currency))+numeric('Balance owed','balance',a.balance)+field('Balance as of','asOf',a.asOf,'date','required max="'+today()+'"')+numeric('Credit limit (optional)','limit',a.limit,'min="0"')+numeric('Regular APR (%)','apr',a.apr,'min="0" max="1000"')+numeric('Minimum payment','minimum',a.minimum,'min="0"')+choice('Minimum payment currency','minimumCurrency',['USD','COP'],a.minimumCurrency)+field('Next due date (optional)','dueDate',a.dueDate,'date')+
   '<label>Linked payment method (optional)<select name="paymentMethod"><option value="">None</option>'+paymentMethods.map(name=>'<option'+(a.paymentMethod===name?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label><label>Notes and promotional terms<textarea name="note" maxlength="2000">'+esc(a.note)+'</textarea></label></div><label class="debt-check"><input name="minimumEstimated" type="checkbox"'+(a.minimumEstimated?' checked':'')+'>Minimum payment is approximate</label><p class="muted">Saving a balance snapshot does not add an expense or change Cash left. Record cash payments once in the timeline.</p>',data=>{
    const updated=recordBalance({...a,name:data.get('name').trim(),currency:data.get('currency'),type:data.get('type'),minimum:num(data,'minimum'),minimumCurrency:data.get('minimumCurrency'),apr:num(data,'apr'),limit:num(data,'limit'),dueDate:data.get('dueDate'),note:data.get('note'),paymentMethod:data.get('paymentMethod'),minimumEstimated:data.has('minimumEstimated')},num(data,'balance'),data.get('asOf'));
    if(account&&a.currency!==updated.currency&&a.history.length>0)throw Error('An account with balance history keeps its original currency. Create a separate account for another currency.');
    budget().debtAccounts=account?all().map(item=>item.id===a.id?updated:item):[...all(),updated];
   },account?'Save account':'Add account');
 };
 const run=value=>{
  const [kind,id]=value.split(':');const account=all().find(a=>a.id===id);dismissTooltip();
  if(kind==='add')return edit();
  if(kind==='import')return document.querySelector('#debt-snapshot-file').click();
  if(kind==='reset'){query='';currency='all';showArchived=false;sort='balance';return refresh();}
  if(!account)return;
  if(kind==='edit')return edit(account);
  if(kind==='activity')return activity(account.paymentMethod||account.name);
  if(kind==='balance')return form('Update balance · '+esc(account.name),'<div class="fields">'+numeric('Balance owed · '+account.currency,'balance',account.balance)+field('Balance as of','asOf',today(),'date','required max="'+today()+'"')+'</div><p class="muted">Use the balance shown by your bank or statement. Interest, fees and payments are reflected in that snapshot; this update does not add a cash transaction.</p>',data=>{budget().debtAccounts=all().map(a=>a.id===id?recordBalance(a,num(data,'balance'),data.get('asOf')):a);},'Save balance');
  if(kind==='archive')return form(account.archived?'Restore account':'Archive account','<p>'+esc(account.name)+(account.archived?' will return to the active debt list.':' will leave the active totals. Its balance history stays in your budget and can be restored.')+'</p>',()=>{budget().debtAccounts=all().map(a=>a.id===id?{...a,archived:!a.archived}:a);},account.archived?'Restore account':'Archive account');
 };
 const mount=()=>{
  const host=document.querySelector('#debt-tracker');if(!host)return;
  host.addEventListener('click',event=>{const button=event.target.closest('[data-debt-action]');if(button){event.stopPropagation();run(button.dataset.debtAction);}});
  const search=host.querySelector('#debt-search');
  search.oninput=()=>{const start=search.selectionStart;query=search.value;refresh();const next=document.querySelector('#debt-search');next.focus();next.setSelectionRange(start,start);};
  host.querySelector('#debt-currency').onchange=event=>{currency=event.target.value;refresh();document.querySelector('#debt-currency').focus();};
  host.querySelector('#debt-sort').onchange=event=>{sort=event.target.value;refresh();document.querySelector('#debt-sort').focus();};
  host.querySelector('#debt-archived').onchange=event=>{showArchived=event.target.checked;refresh();document.querySelector('#debt-archived').focus();};
  host.querySelector('#debt-snapshot-file').onchange=async event=>{
   const file=event.target.files[0];if(!file)return;
   try{const incoming=parseDebtSnapshot(JSON.parse(await file.text()));pending=mergeDebtSnapshot(all(),incoming);
    form('Review debt snapshot','<p>'+pending.added+' new accounts · '+pending.updated+' newer balances · '+pending.skipped+' existing accounts kept.</p><p>Snapshot dates: '+esc([...new Set(incoming.map(a=>a.asOf))].join(', '))+'</p><p class="muted">Only debt accounts are imported. Your cash-flow entries and balances stay unchanged. Newer or same-date balances already in the app are kept.</p>',()=>{budget().debtAccounts=pending.accounts;pending=null;},'Import debts');
   }catch(error){notify('Debt snapshot could not be read',error.message);}
  };
 };
 return {markup,mount};
}
