const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(value,cc)=>value===null||value===undefined?'Amount needed':new Intl.NumberFormat('en-US',{minimumFractionDigits:cc==='USD'?2:0,maximumFractionDigits:2}).format(value)+' '+cc;
const day=value=>value?new Date(value+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):'No date';
export function createMobileExpenses({items,period,periods,today,closed,onMonth,onAdd,onClear,onEdit,onFull,onSync,onExport}){
 let view='pending',currency='All',query='',root;
 function updateSync(){
  const label=root?.querySelector('[data-mobile-sync]'),source=document.getElementById('sync-status');
  if(label&&source){label.textContent=source.textContent;label.dataset.syncState=source.dataset.syncState;}
  const button=root?.querySelector('[data-mobile-sync-action]'),control=document.getElementById('sync-control');if(button&&control){button.textContent=control.textContent;button.hidden=control.hidden;}
 }
 function list(){
  const entries=items(),filtered=entries.filter(e=>(view==='recent'?e.cleared:!e.cleared)&&(currency==='All'||e.row.cc===currency)&&(!query||[e.row.name,e.row.cardPlan?.name??'Cash',money(e.row.actual??e.row.plan,e.row.cc)].join(' ').toLocaleLowerCase().includes(query)));
  filtered.sort((a,b)=>view==='recent'?b.row.actualDate.localeCompare(a.row.actualDate):(a.row.due||'9999').localeCompare(b.row.due||'9999'));
  let group='',html='';
  for(const {row:r,sourceMonth,cleared,locked} of filtered){
   const date=cleared?r.actualDate:r.due,label=cleared?day(date):!date?'No date':date<today()?'Past due':date===today()?'Due today':'Upcoming';
   if(group!==label){html+='<h3 class="mobile-date-group">'+escape(label)+'</h3>';group=label;}
   html+='<article class="mobile-expense-row" data-mobile-entry="'+escape(r.id)+'"><strong>'+escape(r.name)+'</strong><span class="mobile-expense-amount">'+escape(money(cleared?r.actual:r.plan,r.cc))+'</span><small>'+escape(r.cardPlan?.name??'Cash')+' · '+(cleared?'Posted ':'Due ')+escape(day(date))+(sourceMonth!==period()?' · From '+escape(sourceMonth):'')+'</small>'+
    (locked?'<span class="mobile-locked">Closed month</span>':'<button type="button" class="tertiary ledger-quiet" data-mobile-row="'+escape(r.id)+'" data-mobile-source="'+sourceMonth+'" data-mobile-mode="'+(cleared?'edit':'clear')+'" aria-label="'+(cleared?'Edit ':'Clear ')+escape(r.name)+'">'+(cleared?'Edit':'✓ Clear')+'</button>')+'</article>';
  }
  if(!filtered.length){const constrained=query||currency!=='All';html='<div class="mobile-empty"><h3>'+ (constrained?'No matching expenses':view==='pending'?'Nothing to clear':'No cleared expenses yet')+'</h3><p>'+ (constrained?'Try another name or clear the currency filter.':view==='pending'?'Add an expense when you need it.':'Cleared expenses for this month will appear here.')+'</p>'+ (constrained?'<button type="button" class="tertiary" data-mobile-reset>Reset search and filters</button>':'')+'</div>';}
  root.querySelector('[data-mobile-list]').innerHTML=html;
  root.querySelector('[data-mobile-count]').textContent=entries.filter(e=>!e.cleared).length;
  root.querySelector('[data-mobile-list-note]').textContent=view==='pending'?'Clear only after the expense has posted.':'Cleared expenses posted in this month.';
  root.querySelectorAll('[data-mobile-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mobileView===view));
  root.querySelectorAll('[data-mobile-currency]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mobileCurrency===currency));
 }
 function mount(node){
  root=node;root.innerHTML='<header class="mobile-expenses-heading"><div><p>Household Budget</p><h1>Expenses</h1></div><details class="mobile-more"><summary aria-label="More budget options">More</summary><div><button type="button" data-mobile-full>Full budget</button><button type="button" data-mobile-sync-action>Sign in</button><button type="button" data-mobile-export>Download backup</button></div></details></header>'+
   '<div class="mobile-period"><label for="mobile-period">Budget month</label><select id="mobile-period">'+periods().map(p=>'<option value="'+p+'"'+(p===period()?' selected':'')+'>'+new Date(p+'-15T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'})+'</option>').join('')+'</select><span data-mobile-sync role="status"></span></div>'+
   (closed()?'<p class="mobile-closed">This month is closed. Use Full budget to review or reopen it.</p>':'')+
   '<nav class="mobile-expense-tabs" aria-label="Expense views"><button type="button" data-mobile-view="pending" aria-pressed="true">Pending <span data-mobile-count></span></button><button type="button" data-mobile-view="recent" aria-pressed="false">Recent</button></nav>'+
   '<label class="mobile-search-label" for="mobile-expense-search">Find an expense</label><input type="search" id="mobile-expense-search" placeholder="Find an expense" value="'+escape(query)+'" autocomplete="off">'+
   '<div class="mobile-currency-filter" role="group" aria-label="Expense currency">'+['All','USD','COP'].map(c=>'<button type="button" data-mobile-currency="'+c+'" aria-pressed="'+(c===currency)+'">'+(c==='All'?'All currencies':c)+'</button>').join('')+'</div>'+
   '<p class="mobile-list-note" data-mobile-list-note></p><div data-mobile-list></div><footer class="mobile-add-bar"><button type="button" class="primary" data-mobile-add'+(closed()?' disabled':'')+'>＋ Add expense</button></footer>';
  root.querySelector('#mobile-period').onchange=e=>{query='';onMonth(e.target.value);};
  root.querySelector('#mobile-expense-search').oninput=e=>{query=e.target.value.trim().toLocaleLowerCase();list();};
  root.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-mobile-add'))onAdd(currency==='All'?'USD':currency);
   if(b.hasAttribute('data-mobile-full'))onFull();
   if(b.hasAttribute('data-mobile-sync-action'))onSync();
   if(b.hasAttribute('data-mobile-export'))onExport();
   if(b.dataset.mobileView){view=b.dataset.mobileView;list();}
   if(b.dataset.mobileCurrency){currency=b.dataset.mobileCurrency;list();}
   if(b.hasAttribute('data-mobile-reset')){query='';currency='All';root.querySelector('#mobile-expense-search').value='';list();}
   if(b.dataset.mobileRow)(b.dataset.mobileMode==='clear'?onClear:onEdit)(b.dataset.mobileRow,b.dataset.mobileSource);
  };
  list();updateSync();
 }
 return {mount,updateSync,saved(cleared){view=cleared?'recent':'pending';query='';currency='All';}};
}
