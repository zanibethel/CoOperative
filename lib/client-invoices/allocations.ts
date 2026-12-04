import { dollarsToCents, isDraftId } from "./draft.ts";

export type CostShare={
 cost_id:string;source_id:string;source_name:string;target_id:string;target_name:string;expense_date:string;
 label:string;full_cents:number;share_cents:number;basis:string;excluded:boolean;allocated_cents:number;
};
export function splitEvenly(total:number,projects:readonly string[]){
 if(!Number.isSafeInteger(total)||total<1||total>100000000||projects.length<1||projects.length>40||
    total<projects.length||new Set(projects).size!==projects.length||projects.some(p=>!isDraftId(p)))return null;
 const floor=Math.floor(total/projects.length),remainder=total%projects.length;
 return projects.map((project_id,i)=>({project_id,amount_cents:floor+(i<remainder?1:0)}));
}
export function parseCostAllocation(form:FormData){
 const ids=form.getAll("split_project"),amounts=form.getAll("split_amount"),raw=form.get("basis");
 const basis=typeof raw==="string"?raw.trim():"";
 if(ids.length!==amounts.length||ids.length>40)return null;
 const rows:{project_id:string;amount_cents:number}[]=[];
 const seen=new Set<string>();
 for(let i=0;i<ids.length;i++){
  const id=ids[i],v=amounts[i];
  if(typeof id!=="string"||typeof v!=="string")return null;
  const value=v.trim();
  if(!id&&!value)continue;
  const cents=dollarsToCents(value);
  if(!isDraftId(id)||seen.has(id.toLowerCase())||cents===null||cents<=0||cents>100000000)return null;
  rows.push({project_id:id,amount_cents:cents});seen.add(id.toLowerCase());
 }
 if(rows.length&&(!basis||basis.length>160))return null;
 return {basis,rows,total:rows.reduce((s,x)=>s+x.amount_cents,0)};
}
