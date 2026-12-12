// A separate read-only check: no sync controller, budget write or storage mutation.
export const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object'
 ? Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])) : value;
export function summarizeBudget(budget){
 const months=Object.entries(budget?.months??{}).sort(([a],[b])=>a.localeCompare(b));
 return {months:months.length,entries:months.reduce((n,[,m])=>n+(m.rows?.length??0),0),latestMonth:months.at(-1)?.[0]??null};
}
export async function inspectCloudBudget({cloud,email,password,local}){
 // Keep this temporary authentication in memory, separate from normal sync.
 const session=await cloud.signIn(email,password);
 try{
  const remote=await cloud.load(session.access_token);
  if(!remote)return {exists:false,local:summarizeBudget(local)};
  if(!remote.budget?.months||typeof remote.budget.months!=='object')throw Error('The online response is not a budget.');
  return {exists:true,revision:remote.revision,matches:JSON.stringify(canonical(local))===JSON.stringify(canonical(remote.budget)),local:summarizeBudget(local),online:summarizeBudget(remote.budget),budget:remote.budget};
 }finally{
  // Revoke only this temporary session, never the app's existing session.
  await cloud.signOut(session.access_token).catch(()=>{});
 }
}
