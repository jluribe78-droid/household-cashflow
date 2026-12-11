export const emptyFilters=()=>({scope:"all",types:[],statuses:[],from:"",through:"",undated:false,payments:[],attention:[]});
export const sortOptions={"date-asc":"Date · oldest first","date-desc":"Date · newest first","name-asc":"Item · A–Z","name-desc":"Item · Z–A","amount-desc":"Amount · high to low","amount-asc":"Amount · low to high","status-asc":"Status"};
export const normalize=value=>String(value??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
export function filterCount(filters){return Object.values(filters).reduce((n,v)=>n+(Array.isArray(v)?v.length:v&&v!=="all"?1:0),0);}
function matchesSearch(row,query){
 const terms=normalize(query).trim().split(/\s+/).filter(Boolean);
 const text=normalize(row.search);
 return terms.every(term=>{
  if(text.includes(term))return true;
  if(/^[$€£]?\d[\d,]*(?:\.\d+)?$/.test(term)){
   const value=Number(term.replace(/[$€£,]/g,""));
   return (row.amounts??[row.amount]).some(amount=>amount!==null&&amount!==undefined&&Math.abs(amount)===value);
  }
  return false;
 });
}
export function tableView(rows,{query="",filters=emptyFilters(),sort="date-asc"}={}){
 const matches=rows.filter(row=>matchesSearch(row,query)&&
  (filters.scope==="all"||row.group===filters.scope)&&
  (!filters.types.length||filters.types.includes(row.type))&&
  (!filters.statuses.length||(row.statuses??[row.status]).some(status=>filters.statuses.includes(status)))&&
  (!filters.from&&!filters.through&&!filters.undated||
   (!row.date?filters.undated:(!filters.undated||filters.from||filters.through)&&(!filters.from||row.date>=filters.from)&&(!filters.through||row.date<=filters.through)))&&
  (!filters.payments.length||(row.payments??[row.payment]).some(payment=>filters.payments.includes(payment)))&&
  (!filters.attention.length||filters.attention.some(label=>row.attention.includes(label))));
 const [field,direction]=sort.split("-");const sign=direction==="desc"?-1:1;
 matches.sort((a,b)=>{
  const x=field==="name"?a.name:field==="amount"?a.amount:field==="status"?a.status:a.date||null;
  const y=field==="name"?b.name:field==="amount"?b.amount:field==="status"?b.status:b.date||null;
  if(x===null||x===undefined)return y===null||y===undefined?a.order-b.order:1;
  if(y===null||y===undefined)return -1;
  const compare=typeof x==="number"?x-y:String(x).localeCompare(String(y),undefined,{numeric:true,sensitivity:"base"});
  return sign*compare||a.order-b.order;
 });
 return {rows:matches,total:rows.length,empty:matches.length?null:query.trim()&&filterCount(filters)?"search-and-filters":query.trim()?"search":filterCount(filters)?"filters":"empty"};
}
