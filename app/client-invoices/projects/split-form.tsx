"use client";
import { useActionState,useState } from "react";
import { dollars,dollarsToCents,unitInput } from "@/lib/client-invoices/draft";
import type { CostShare } from "@/lib/client-invoices/allocations";
import type { Cost } from "./forms";
import { saveCostSplit } from "./actions";
import styles from "../invoice.module.css";

export function CostSplitForm({cost,project,choices,existing,month}:{cost:Cost;project:string;choices:{id:string;name:string}[];existing:CostShare[];month:string}){
 const [state,action,pending]=useActionState(saveCostSplit,{});
 const [rows,setRows]=useState(existing.map((s,i)=>({key:i,project:s.target_id,amount:unitInput(s.share_cents)})));
 const [next,setNext]=useState(rows.length);
 const [basis,setBasis]=useState(existing[0]?.basis??"");
 const assigned=rows.reduce((s,row)=>s+(row.project?dollarsToCents(row.amount.trim())??0:0),0);
 return <form action={action} className={styles.editor}>
  <input type="hidden" name="id" value={cost.id}/>
  <input type="hidden" name="project_id" value={project}/>
  <input type="hidden" name="revision" value={cost.revision}/>
  <input type="hidden" name="month" value={month}/>
  <p>Full bill <strong>{dollars(cost.amount_cents)}</strong> · Project shares {dollars(assigned)} · {assigned>cost.amount_cents?"Over by "+dollars(assigned-cost.amount_cents):"Unallocated "+dollars(cost.amount_cents-assigned)}</p>
  {rows.map((row,i)=><div key={row.key} className={styles.splitRow}>
   <label>Project {i+1}<select name="split_project" value={row.project} onChange={e=>setRows(prev=>prev.map(r=>r.key===row.key?{...r,project:e.target.value}:r))}>
    <option value="">Choose a project</option>{choices.map(x=><option key={x.id} value={x.id} disabled={rows.some(r=>r.key!==row.key&&r.project===x.id)}>{x.name}</option>)}
   </select></label>
   <label>Share {i+1} (USD)<input name="split_amount" value={row.amount} onChange={e=>setRows(prev=>prev.map(r=>r.key===row.key?{...r,amount:e.target.value}:r))} inputMode="decimal" maxLength={10}/></label>
   <button type="button" aria-label={"Remove share "+(i+1)} onClick={()=>setRows(prev=>prev.filter(r=>r.key!==row.key))}>Remove</button>
  </div>)}
  {rows.length<Math.min(40,choices.length)&&<button type="button" onClick={()=>{setRows(prev=>[...prev,{key:next,project:"",amount:""}]);setNext(next+1);}}>Add project share</button>}
  <label>Split basis<input name="basis" value={basis} onChange={e=>setBasis(e.target.value)} maxLength={160} placeholder="For example: equal share of the base plan"/></label>
  {state.error&&<p role="alert">{state.error}</p>}
  <button type="submit" disabled={pending||assigned>cost.amount_cents}>Save cost split</button>
  <p>Unallocated amounts stay with the bill’s original project. Excluded bills and their shares don’t count toward costs.</p>
 </form>;
}
