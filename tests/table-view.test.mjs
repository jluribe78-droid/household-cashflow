import assert from 'node:assert/strict';
import {test} from 'node:test';
import {emptyFilters,tableView,filterCount} from '../v2-f/table-view.mjs';
const rows=[
 {name:'Café internet',search:'Café internet note family USD',amount:1250,amounts:[1250],date:'2026-12-20',group:'usd',type:'Expense',status:'Pending',payment:'Cash',attention:['Cash shortfall'],order:0,balance:-50},
 {name:'Card payment',search:'Card payment fictional USD',amount:20,amounts:[20],date:'2026-12-20',group:'usd',type:'Card repayment',status:'Cleared',payment:'Card A',attention:[],order:1,balance:-70},
 {name:'Unknown',search:'Unknown COP',amount:null,amounts:[null],date:'',group:'cop',type:'Expense',status:'Pending',payment:'Cash',attention:['Missing date','Missing amount'],order:2,balance:null},
 {name:'Zero plan',search:'Zero plan USD remittance',amount:0,amounts:[0],date:'2026-12-01',group:'remittances',type:'Remittance',status:'Pending',payment:'Cash',attention:['Projected COP coverage'],order:3,balance:null}
];
test('Search normalizes accents, supports formatted numeric amounts, and combines all terms',()=>{
 assert.equal(tableView(rows,{query:'cafe USD'}).rows[0].name,'Café internet');
 assert.equal(tableView(rows,{query:'$1,250.00 USD'}).rows[0].amount,1250);
 assert.equal(tableView(rows,{query:'1250 COP'}).rows.length,0);
 assert.equal(tableView(rows,{query:'0 remittance'}).rows[0].amount,0);
});
test('Filters combine with AND and choices within a field with OR; date ranges include optional undated entries',()=>{
 const filters={...emptyFilters(),types:['Expense','Card repayment'],statuses:['Pending'],payments:['Cash'],attention:['Cash shortfall','Missing amount']};
 assert.equal(filterCount(filters),6);
 assert.deepEqual(tableView(rows,{filters}).rows.map(x=>x.name),['Café internet','Unknown']);
 filters.scope='usd';assert.equal(tableView(rows,{filters}).rows.length,1);
 const range={...emptyFilters(),from:'2026-12-20',through:'2026-12-20'};
 assert.equal(tableView(rows,{filters:range}).rows.length,2);
 range.undated=true;assert.equal(tableView(rows,{filters:range}).rows.length,3);
 assert.equal(tableView(rows,{filters:{...emptyFilters(),undated:true}}).rows[0].name,'Unknown');
});
test('Sorts numbers with zero intact, puts unknowns last in both directions, and preserves ties and balances',()=>{
 const before=JSON.stringify(rows);
 assert.deepEqual(tableView(rows,{sort:'amount-desc'}).rows.map(x=>x.amount),[1250,20,0,null]);
 assert.deepEqual(tableView(rows,{sort:'amount-asc'}).rows.map(x=>x.amount),[0,20,1250,null]);
 assert.deepEqual(tableView(rows,{sort:'date-desc'}).rows.map(x=>x.name),['Café internet','Card payment','Zero plan','Unknown']);
 assert.equal(JSON.stringify(rows),before);
 for(const item of tableView(rows,{sort:'name-desc'}).rows)assert.equal(item.balance,rows.find(r=>r.name===item.name).balance);
});
test('Keeps empty-ledger, no-search-results, no-filter-results and combined reasons distinct',()=>{
 assert.equal(tableView([]).empty,'empty');
 assert.equal(tableView(rows,{query:'not-found'}).empty,'search');
 const filters={...emptyFilters(),statuses:['Past due']};
 assert.equal(tableView(rows,{filters}).empty,'filters');
 assert.equal(tableView(rows,{filters,query:'not-found'}).empty,'search-and-filters');
});
