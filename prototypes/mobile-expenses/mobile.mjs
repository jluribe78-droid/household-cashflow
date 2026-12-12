// Deliberately isolated sample: no storage, authentication, network or live ledger.
const today='2026-12-12',q=id=>document.getElementById(id),form=q('expense-form'),dialog=q('expense-dialog');
let tab='pending',currency='All',editing=null,mode='add',resultId=null,nextId=5;
let entries=[{id:1,name:'Sample utilities',amount:80,currency:'USD',payment:'Cash',date:today,cleared:false},{id:2,name:'Coffee',amount:8,currency:'USD',payment:'Sample card',date:today,cleared:false},{id:3,name:'Sample internet',amount:95000,currency:'COP',payment:'Cash',date:'2026-12-15',cleared:false},{id:4,name:'Sample groceries',amount:49,currency:'USD',payment:'Cash',date:'2026-12-11',cleared:true}];
const money=e=>new Intl.NumberFormat('en-US',{minimumFractionDigits:e.currency==='USD'?2:0,maximumFractionDigits:e.currency==='USD'?2:0}).format(e.amount)+' '+e.currency;
const labelDate=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
function element(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
function notify(text,id){resultId=id;q('message').hidden=false;q('message').querySelector('span').textContent=text;}
function render(){
 q('pending-count').textContent=entries.filter(e=>!e.cleared).length;q('pending-tab').setAttribute('aria-pressed',tab==='pending');q('recent-tab').setAttribute('aria-pressed',tab==='recent');
 document.querySelectorAll('[data-currency]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.currency===currency));
 q('list-heading').textContent=tab==='pending'?'Pending entries for this month. Clear only after posting.':'Entries you have marked cleared.';
 const search=q('search').value.trim().toLowerCase();let visible=entries.filter(e=>(tab==='recent'?e.cleared:!e.cleared)&&(currency==='All'||e.currency===currency)&&(!search||[e.name,e.payment,money(e)].join(' ').toLowerCase().includes(search))).sort((a,b)=>tab==='recent'?b.date.localeCompare(a.date):a.date.localeCompare(b.date));
 const list=q('expense-list');list.replaceChildren();let group;
 for(const entry of visible){
  const next=tab==='recent'?labelDate(entry.date):entry.date<today?'Past due':entry.date===today?'Due today':'Upcoming';
  if(group!==next){list.append(element('h3','',next));group=next;}
  const row=element('article','expense');row.id='sample-entry-'+entry.id;row.append(element('div','expense-name',entry.name),element('div','expense-amount',money(entry)),element('div','expense-meta',entry.payment+' · '+(entry.cleared?'Posted ':'Due ')+labelDate(entry.date)));
  if(entry.date<today&&!entry.cleared)row.querySelector('.expense-meta').append(element('div','expense-attention','Check posting before clearing'));
  const action=element('button','expense-action',entry.cleared?'Edit':'✓ Clear');action.type='button';action.setAttribute('aria-label',(entry.cleared?'Edit ':'Clear ')+entry.name);action.onclick=()=>open(entry.cleared?'edit':'clear',entry);row.append(action);list.append(row);
 }
 if(!visible.length){const empty=element('div','empty');empty.append(element('h3','',search?'No matching expenses':tab==='pending'?'Nothing to clear':'No cleared expenses yet'),element('p','muted',search?'Try a different name or remove the currency filter.':'Add an expense or choose another view.'));if(search||currency!=='All'){const reset=element('button','','Reset search and filters');reset.onclick=()=>{q('search').value='';currency='All';render();};empty.append(reset);}list.append(empty);}
}
function open(nextMode,entry){
 mode=nextMode;editing=entry?.id??null;q('message').hidden=true;form.reset();q('form-error').textContent='';const clear=mode==='clear';
 q('form-heading').textContent=clear?'Mark as cleared':mode==='edit'?'Edit expense':'Add expense';q('form-context').textContent=clear?entry.name+' · Check the amount, payment method and posted date.':'December 2026 · sample preview';q('save-expense').textContent=clear?'Confirm cleared':mode==='edit'?'Save changes':'Add expense';
 form.elements.amount.value=entry?String(entry.amount):'';form.elements.currency.value=entry?.currency??(currency==='All'?'USD':currency);form.elements.currency.disabled=clear;form.elements.name.value=entry?.name??'';form.elements.name.required=!clear;form.elements.payment.value=entry?.payment??'Cash';form.elements.date.value=clear?today:entry?.date??today;form.elements.date.max=clear||entry?.cleared?today:'';form.elements.cleared.checked=entry?.cleared??false;form.elements.note.value=entry?.note??'';
 q('name-field').hidden=clear;q('cleared-field').hidden=clear;q('cleared-hint').hidden=clear;q('more-fields').hidden=clear;q('date-label').textContent=clear||entry?.cleared?'Posted date':'Date';dialog.showModal();form.elements.amount.focus();form.elements.amount.select();
}
q('add-expense').onclick=()=>open('add');q('cancel-form').onclick=()=>dialog.close();q('search').oninput=render;q('pending-tab').onclick=()=>{tab='pending';render();};q('recent-tab').onclick=()=>{tab='recent';render();};
document.querySelectorAll('[data-currency]').forEach(b=>b.onclick=()=>{currency=b.dataset.currency;render();});
form.elements.cleared.onchange=()=>{q('date-label').textContent=form.elements.cleared.checked?'Posted date':'Date';form.elements.date.max=form.elements.cleared.checked?today:'';};
form.onsubmit=event=>{
 event.preventDefault();const code=form.elements.currency.value,raw=form.elements.amount.value.trim(),amount=Number(raw);
 if(!/^\d+(\.\d+)?$/.test(raw)||!Number.isFinite(amount)||amount<=0||(code==='USD'?raw.split('.')[1]?.length>2:!Number.isInteger(amount))){q('form-error').textContent=code==='USD'?'Enter a positive amount with up to two decimal places.':'Enter a positive amount in whole COP.';form.elements.amount.focus();return;}
 const cleared=mode==='clear'||form.elements.cleared.checked,date=form.elements.date.value;if(cleared&&date>today){q('form-error').textContent='Use the date it actually posted, up to today.';return;}
 const previous=entries.find(e=>e.id===editing);const entry={id:editing??nextId++,name:mode==='clear'?previous.name:form.elements.name.value.trim(),amount,currency:code,payment:form.elements.payment.value,date,cleared,note:form.elements.note.value};if(!entry.name){q('form-error').textContent='Enter what the expense was for.';return;}
 if(previous)entries=entries.map(e=>e.id===editing?entry:e);else entries.push(entry);dialog.close();render();notify(cleared?'Sample marked cleared.':'Sample expense added.',entry.id);
};
q('dismiss-message').onclick=()=>q('message').hidden=true;q('view-result').onclick=()=>{const e=entries.find(e=>e.id===resultId);if(!e)return;tab=e.cleared?'recent':'pending';currency='All';q('search').value='';render();document.getElementById('sample-entry-'+e.id)?.scrollIntoView({block:'center'});};
render();
