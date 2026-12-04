import type { Metadata } from "next";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { notFound,redirect } from "next/navigation";
import { clientInvoiceOwner } from "@/lib/client-invoices/server";
import { dollars,isDraftId } from "@/lib/client-invoices/draft";
import { costsTable,projectsTable,categories,cadences,period } from "@/lib/client-invoices/projects";
import { ProjectForm,CostForm,type Project,type Cost } from "./forms";
import type { CostShare } from "@/lib/client-invoices/allocations";
import { CostSplitForm } from "./split-form";
import styles from "../invoice.module.css";

export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Project Reports | CoOperative",robots:{index:false,follow:false}};
const home="/client-invoices/projects";
type Figures={project_id:string;cost_cents:number;billed_cents:number;paid_cents:number;open_cents:number;uncollectible_cents:number;draft_cents:number};

export default async function ProjectReports({searchParams}:{searchParams:Promise<{project?:string;month?:string;cost?:string;saved?:string}>}){
 const q=await searchParams;
 const owner=await clientInvoiceOwner();
 if(owner.kind==="signed-out")redirect("/login?next=%2Fclient-invoices%2Fprojects");
 if(owner.kind!=="owner")notFound();
 if(q.project!==undefined&&!isDraftId(q.project)||q.cost!==undefined&&!isDraftId(q.cost))notFound();
 const {month,start,end}=period(q.month);
 const [projects,figures]=await Promise.all([
  owner.db.from(projectsTable).select("id,name,planned_cents,cadence,revision").eq("owner_id",owner.id).order("name").limit(500),
  owner.db.rpc("read_client_project_report_v2",{report_owner:owner.id,report_start:start,report_end:end}).limit(500),
 ]);
 if(projects.error||figures.error)return <main className="shell"><h1>Project Reports</h1><p>Reports are temporarily unavailable.</p><Link href="/client-invoices">Back to Client Invoices</Link></main>;
 const all=(projects.data??[]) as Project[];
 const current=q.project?all.find(p=>p.id===q.project):all[0];
 if(q.project&&!current||q.cost&&!current)notFound();
 const base=current?home+"?project="+current.id+(month?"&month="+month:""):home;
 const byProject=new Map(((figures.data??[]) as Figures[]).map(x=>[x.project_id,x]));
 const money=(value:number|undefined)=>dollars(Number(value??0));
 const results=byProject.get(current?.id??"");
 const costRows=owner.db.from(costsTable);
 let recent=costRows.select("id,description,cost_date,category,amount_cents,excluded,revision")
  .eq("owner_id",owner.id).eq("project_id",current?.id??"00000000-0000-0000-0000-000000000000");
 if(start&&end)recent=recent.gte("cost_date",start).lt("cost_date",end);
 const sharesFor=(selected_cost:string|null)=>owner.db.rpc("read_client_cost_shares",{
   report_owner:owner.id,local_project:current?.id,report_start:start,report_end:end,selected_cost,
 }).limit(500);
 const [costs,selected,periodShares,editShares]=await Promise.all([
   current?recent.order("cost_date",{ascending:false}).order("id").limit(24):null,
   current&&q.cost?costRows.select("id,description,cost_date,category,amount_cents,excluded,revision")
    .eq("owner_id",owner.id).eq("project_id",current.id).eq("id",q.cost).maybeSingle():null,
   current?sharesFor(null):null,
   current&&q.cost?sharesFor(q.cost):null,
 ]);
 if(q.cost&&!selected?.error&&!selected?.data)notFound();
 const today=new Date().toISOString().slice(0,10);
 const recentCosts=(costs?.data??[]) as Cost[];
 const totalCosts=[...byProject.values()].reduce((sum,r)=>sum+Number(r.cost_cents),0);
 const allShares=(periodShares?.data??[]) as CostShare[];
 const sharedIn=allShares.filter(s=>s.target_id===current?.id);
 const activeCost=(selected?.data??undefined) as Cost|undefined;
 return <main className={"shell "+styles.invoicePage}>
  <nav><Link href="/client-invoices">Client Invoices</Link><Link href="/">CoOperative</Link></nav>
  <p className="eyebrow">Owner workspace</p>
  <h1>Project Reports</h1>
  <p>Compare your planned price, invoice records, and costs by project. Sandbox invoices and void invoices never count as revenue.</p>
  {q.saved==="1"&&<p role="status">Saved.</p>}
  <form method="get" action={home} className={styles.reportFilter}>
    {current&&<input type="hidden" name="project" value={current.id}/>}
    <label>Report month (optional)<input type="month" name="month" defaultValue={month}/></label>
    <button type="submit">Apply month</button>
    {month&&<Link href={current?home+"?project="+current.id:home}>All dates</Link>}
  </form>
  <p>{month?"Showing "+month:"Showing all dates"}. Costs use the date you log for the expense. Invoices use the date you first recorded them here (UTC). Paid is the current manually recorded status, not the date cash arrived.</p>
  <p><strong>Total logged costs across projects: {money(totalCosts)}</strong> · Shared bills are counted once.</p>
  <section className={styles.projectCards} aria-label="Project overview">
   {all.map((p)=>{
    const r=byProject.get(p.id);
    return <article key={p.id} className={styles.projectCard}>
      <h2><Link aria-current={p.id===current?.id?"page":undefined} href={home+"?project="+p.id+(month?"&month="+month:"")}>{p.name}</Link></h2>
      <p>Planned: {p.planned_cents==null?"Not set":money(p.planned_cents)+" · "+(p.cadence?cadences[p.cadence]:"")}</p>
      <p>Billed {money(r?.billed_cents)} · Costs {money(r?.cost_cents)}</p>
    </article>;
   })}
  </section>
  <div className={styles.layout}>
    <section><h2>Add a project</h2><ProjectForm id={randomUUID()} month={month}/></section>
    {current&&<section>
      <h2>{current.name}</h2>
      <dl className={styles.reportFigures}>
        <div><dt>Draft charges</dt><dd>{money(results?.draft_cents)}</dd></div>
        <div><dt>Billed</dt><dd>{money(results?.billed_cents)}</dd></div>
        <div><dt>Marked paid</dt><dd>{money(results?.paid_cents)}</dd></div>
        <div><dt>Open / unpaid</dt><dd>{money(results?.open_cents)}</dd></div>
        <div><dt>Uncollectible</dt><dd>{money(results?.uncollectible_cents)}</dd></div>
        <div><dt>Logged costs</dt><dd>{money(results?.cost_cents)}</dd></div>
        <div><dt>Marked paid less costs</dt><dd>{money(Number(results?.paid_cents??0)-Number(results?.cost_cents??0))}</dd></div>
      </dl>
      <ProjectForm key={current.id+":"+current.revision} id={current.id} project={current} month={month}/>
    </section>}
    {current&&<section className={styles.payment}>
      <h2>{activeCost?"Edit cost":"Log a cost"}</h2>
      {selected?.error?<p>Cost unavailable. Try again.</p>:<CostForm key={activeCost?activeCost.id+":"+activeCost.revision:current.id} id={activeCost?.id??randomUUID()} project={current.id} month={month} cost={activeCost} today={today}/>}
      {q.cost&&<p><Link href={base}>Back to adding costs</Link></p>}
      <h3>Recent costs in this period</h3>
      {costs?.error?<p>Cost history is unavailable.</p>:recentCosts.length?<ul>{recentCosts.map(cost=>{
       const shares=allShares.filter(s=>s.cost_id===cost.id&&s.source_id===current.id);
       return <li key={cost.id}>
        <Link href={base+"&cost="+cost.id}>{cost.description}</Link> · {categories[cost.category]} · {cost.cost_date} · Full cost {money(cost.amount_cents)}{cost.excluded?" (excluded)":""}
        {shares.length>0&&<><p>Allocated {money(shares[0].allocated_cents)} · Unallocated {money(cost.amount_cents-Number(shares[0].allocated_cents))}</p>
         <ul>{shares.map(s=><li key={s.target_id}>{s.target_name}: {money(s.share_cents)}</li>)}</ul><p>{shares[0].basis}</p></>}
       </li>;})}</ul>:<p>No costs logged directly here yet.</p>}
      {periodShares?.error&&<p>Shared cost details are temporarily unavailable.</p>}
      {sharedIn.length>0&&<><h3>Shares from other projects</h3>
       <ul>{sharedIn.map(s=><li key={s.cost_id}><strong>{money(s.share_cents)}</strong> of {money(s.full_cents)} · {s.label} · {s.source_name} · {s.expense_date}{s.excluded?" (excluded)":""}<p>{s.basis}</p></li>)}</ul></>}
      {activeCost&&<><h3>Split this bill across projects</h3>{editShares?.error?<p>Split details unavailable.</p>:
       <CostSplitForm key={activeCost.id+":"+activeCost.revision} cost={activeCost} project={current.id} month={month}
        choices={all.filter(x=>x.id!==current.id)} existing={((editShares?.data??[]) as CostShare[]).filter(s=>s.source_id===current.id)}/>}</>}
      <p>For a shared bill, log its full amount once. Open that cost to assign shares to other projects.</p>
    </section>}
  </div>
  <p>To include a draft or invoice, open it in <Link href="/client-invoices">Client Invoices</Link> and assign it to a project.</p>
 </main>;
}
