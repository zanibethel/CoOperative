"use client";
import { useActionState,useState } from "react";
import { unitInput } from "@/lib/client-invoices/draft";
import { cadences,categories,type Cadence,type CostCategory } from "@/lib/client-invoices/projects";
import { saveProject,saveCost,linkInvoice } from "./actions";
import styles from "../invoice.module.css";

export type Project={id:string;name:string;planned_cents:number|null;cadence:Cadence|null;revision:number};
export type Cost={id:string;description:string;category:CostCategory;cost_date:string;amount_cents:number;excluded:boolean;revision:number};

export function ProjectForm({id,project,month}:{id:string;project?:Project;month:string}){
 const [state,action,pending]=useActionState(saveProject,{});
 const [name,setName]=useState(project?.name??"");
 const [planned,setPlanned]=useState(project?.planned_cents==null?"":unitInput(project.planned_cents));
 const [cadence,setCadence]=useState<Cadence>(project?.cadence??"monthly");
 return <form action={action} className={styles.editor}>
  <input type="hidden" name="id" value={id}/><input type="hidden" name="revision" value={project?.revision??0}/><input type="hidden" name="month" value={month}/>
  <label>Project name<input name="name" value={name} onChange={e=>setName(e.target.value)} maxLength={100} required/></label>
  <label>Planned charge (USD, optional)<input name="planned" inputMode="decimal" value={planned} onChange={e=>setPlanned(e.target.value)} maxLength={10}/></label>
  <label>Charge schedule<select name="cadence" value={cadence} onChange={e=>setCadence(e.target.value as Cadence)}>{Object.entries(cadences).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
  {state.error&&<p role="alert">{state.error}</p>}
  <button type="submit" disabled={pending}>{project?"Update project":"Add project"}</button>
 </form>;
}
export function CostForm({id,project,month,cost,today}:{id:string;project:string;month:string;cost?:Cost;today:string}){
 const [state,action,pending]=useActionState(saveCost,{});
 const [values,set]=useState({description:cost?.description??"",cost_date:cost?.cost_date??today,category:cost?.category??"hosting",amount:cost?unitInput(cost.amount_cents):"",excluded:cost?.excluded??false});
 return <form action={action} className={styles.editor}>
  <input type="hidden" name="id" value={id}/><input type="hidden" name="revision" value={cost?.revision??0}/><input type="hidden" name="project_id" value={project}/><input type="hidden" name="month" value={month}/>
  <label>Cost description<input name="description" value={values.description} onChange={e=>set({...values,description:e.target.value})} maxLength={160} required/></label>
  <label>Cost date<input name="cost_date" type="date" value={values.cost_date} onChange={e=>set({...values,cost_date:e.target.value})} required/></label>
  <label>Cost category<select name="category" value={values.category} onChange={e=>set({...values,category:e.target.value as CostCategory})}>{Object.entries(categories).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
  <label>Cost amount (USD)<input name="amount" inputMode="decimal" value={values.amount} onChange={e=>set({...values,amount:e.target.value})} maxLength={10} required/></label>
  {cost&&<label className={styles.sandboxConsent}><input name="excluded" type="checkbox" checked={values.excluded} onChange={e=>set({...values,excluded:e.target.checked})}/>Exclude this entry from totals</label>}
  {state.error&&<p role="alert">{state.error}</p>}
  <button type="submit" disabled={pending}>{cost?"Update cost":"Log cost"}</button>
 </form>;
}
export function ProjectLinkForm({id,choices,selected}:{id:string;choices:{id:string;name:string}[];selected:string}){
 const [state,action,pending]=useActionState(linkInvoice,{});
 const [project,setProject]=useState(selected);
 return <form action={action} className={styles.editor}>
  <input type="hidden" name="id" value={id}/>
  <label>Project<select name="project_id" value={project} onChange={e=>setProject(e.target.value)}><option value="">No project</option>{choices.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
  {state.error&&<p role="alert">{state.error}</p>}
  <button type="submit" disabled={pending||project===selected}>Save project assignment</button>
 </form>;
}
