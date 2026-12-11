import { restore as restoreLedger } from '../v2-d/model.mjs';
const date=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const number=value=>value===null||Number.isFinite(value);
const text=(value,max=2000)=>typeof value==='string'&&value.length<=max;
export function validateDebt(account){
 if(!account||!text(account.id,100)||!account.id||!text(account.name,160)||!account.name.trim()||!['USD','COP'].includes(account.currency)||
  !['Credit card','Personal loan','Credit line','Mortgage','Other'].includes(account.type)||!number(account.balance)||
  !number(account.minimum)||account.minimum!==null&&account.minimum<0||!['USD','COP'].includes(account.minimumCurrency)||
  !number(account.apr)||account.apr!==null&&(account.apr<0||account.apr>1000)||!number(account.limit)||account.limit!==null&&account.limit<0||
  !date(account.asOf)||account.dueDate!==''&&!date(account.dueDate)||!text(account.note)||!text(account.paymentMethod,160)||
  typeof account.archived!=='boolean'||typeof account.minimumEstimated!=='boolean'||!text(account.sourceKey,200)||
  !Array.isArray(account.history)||account.history.length>10000||!account.history.every(point=>point&&date(point.date)&&number(point.balance)&&['manual','import'].includes(point.source)))throw Error('Invalid debt account. Check its name, currency, dates and amounts.');
 return account;
}
export function restoreBudget(value){
 const budget=restoreLedger(value);
 if(budget.debtAccounts!==undefined&&(!Array.isArray(budget.debtAccounts)||budget.debtAccounts.length>1000))throw Error('Invalid debt accounts');
 const ids=new Set();
 for(const account of budget.debtAccounts??[]){validateDebt(account);if(ids.has(account.id))throw Error('Duplicate debt account');ids.add(account.id);}
 return budget;
}
export function recordBalance(account,balance,asOf,source='manual'){
 if(!number(balance)||!date(asOf))throw Error('Enter a valid balance and date.');
 const history=[...account.history.filter(point=>point.date!==asOf),{date:asOf,balance,source}].sort((a,b)=>a.date.localeCompare(b.date));
 const latest=history.at(-1);
 return validateDebt({...account,balance:latest.balance,asOf:latest.date,history});
}
export function debtSummary(accounts){
 const active=accounts.filter(account=>!account.archived);
 return Object.fromEntries(['USD','COP'].map(currency=>{
  const native=active.filter(account=>account.currency===currency);
  const minima=active.filter(account=>account.minimumCurrency===currency);
  return [currency,{balance:native.reduce((sum,account)=>sum+Math.max(0,account.balance??0),0),unknown:native.filter(a=>a.balance===null).length,
   minimum:minima.reduce((sum,account)=>sum+(account.minimum??0),0),minimumUnknown:minima.filter(a=>a.minimum===null).length,count:native.length}];
 }));
}
export function parseDebtSnapshot(value){
 if(value?.format!=='household-debt-snapshot'||value.version!==1||!Array.isArray(value.accounts)||value.accounts.length>1000)throw Error('Choose a Household Budget debt snapshot.');
 const accounts=value.accounts.map(validateDebt);
 const ids=new Set(accounts.map(account=>account.id));
 if(ids.size!==accounts.length)throw Error('The snapshot has duplicate account IDs.');
 return accounts;
}
export function mergeDebtSnapshot(existing,incoming){
 const accounts=structuredClone(existing);let added=0,updated=0,skipped=0;
 for(const debt of incoming){
  const index=accounts.findIndex(account=>debt.sourceKey&&account.sourceKey===debt.sourceKey||account.currency===debt.currency&&account.name.toLowerCase()===debt.name.toLowerCase());
  if(index<0){accounts.push(debt);added++;continue;}
  const old=accounts[index];
  if(old.asOf>=debt.asOf){skipped++;continue;}
  accounts[index]=recordBalance({...debt,id:old.id,archived:old.archived,history:old.history},debt.balance,debt.asOf,'import');updated++;
 }
 return {accounts,added,updated,skipped};
}
