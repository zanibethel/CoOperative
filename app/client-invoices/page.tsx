import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { dollars, isDraftId } from "@/lib/client-invoices/draft";
import { clientInvoiceOwner } from "@/lib/client-invoices/server";
import { InvoiceEditor, PrintDraft, type EditableDraft } from "./editor";
import { sandboxSettings,hostedSandboxLink,type SandboxStatus } from "@/lib/client-invoices/sandbox";
import { paymentTable } from "@/lib/client-invoices/sandbox-server";
import { SandboxPanel } from "./sandbox-panel";
import { externalTable,normalizeInvoiceUrl,recordLabels,type RecordStatus,type RecordMode } from "@/lib/client-invoices/external";
import { ExternalInvoicePanel,type ExternalRecordView } from "./external-panel";
import { invoiceProjectControls } from "@/lib/client-invoices/project-server";
import { ProjectLinkForm } from "./projects/forms";
import styles from "./invoice.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Client Invoices | CoOperative", robots: { index: false, follow: false } };
type Draft = EditableDraft & { total_cents: number };

export default async function ClientInvoices({searchParams}: {searchParams: Promise<{draft?: string; saved?: string; page?: string; stripe?: string; recorded?: string; project_saved?: string}>}) {
  const q = await searchParams;
  const owner = await clientInvoiceOwner();
  if (owner.kind === "signed-out") redirect("/login?next=%2Fclient-invoices");
  if (owner.kind !== "owner") notFound();
  if (q.draft !== undefined && !isDraftId(q.draft)) notFound();
  const offset = typeof q.page === "string" && /^[1-9]\d{0,3}$/.test(q.page) ? Number(q.page) * 20 : 0;
  const drafts = owner.db.from("client_invoice_drafts");
  const [list, selected] = await Promise.all([
    drafts.select("id,client_name,due_date,total_cents").eq("owner_id", owner.id).order("updated_at",{ascending:false}).order("id").range(offset,offset+19),
    q.draft ? drafts.select("id,revision,client_name,client_email,due_date,notes,lines,total_cents")
      .eq("owner_id", owner.id).eq("id", q.draft).maybeSingle() : null,
  ]);
  if (list.error || selected?.error) return <main className="shell"><h1>Client Invoices</h1><p>Drafts are temporarily unavailable. No invoices were sent.</p><Link href="/">Back to CoOperative</Link></main>;
  if (q.draft && !selected?.data) notFound();
  const current = (selected?.data ?? null) as Draft | null;
  const cfg = sandboxSettings();
  const sandboxPreview = process.env.VERCEL_ENV === "preview";
  const attached = current && sandboxPreview ? await owner.db.from(paymentTable)
    .select("status,checkout_url,amount_paid_cents,stripe_account")
    .eq("draft_id",current.id).eq("owner_id",owner.id).maybeSingle() : null;
  const payment = attached?.data ? {
    status:attached.data.status as SandboxStatus,
    link:attached.data.stripe_account===cfg?.account?hostedSandboxLink(attached.data.checkout_url):null,
    paid:attached.data.amount_paid_cents as number,
  } : null;
  const available=Boolean(cfg&&!attached?.error&&(!attached?.data||attached.data.stripe_account===cfg?.account));
  const ext=owner.db.from(externalTable);
  const [external,labels] = await Promise.all([
    current?ext.select("revision,invoice_number,mode,status,invoice_url,amount_cents,updated_at")
      .eq("draft_id",current.id).eq("owner_id",owner.id).maybeSingle():null,
    list.data.length?ext.select("draft_id,invoice_number,status,mode")
      .eq("owner_id",owner.id).in("draft_id",list.data.map(x=>x.id)):null,
  ]);
  const record=external?.data?{
    ...external.data,
    invoice_url:normalizeInvoiceUrl(external.data.invoice_url??"",external.data.mode as RecordMode),
  } as ExternalRecordView:null;
  const listRecords=new Map((labels?.data??[]).map(r=>[r.draft_id,r]));
  const assignments=current?await invoiceProjectControls(owner.db,owner.id,current.id):null;
  const blank = {id:randomUUID(),revision:0,client_name:"",client_email:null,due_date:"",notes:"",lines:[]};
  const preview = current && <article className={styles.sheet} aria-label="Saved draft preview">
    <header><h2>Draft invoice</h2><strong>DRAFT · NOT SENT</strong></header>
    <p><b>Bill to:</b> {current.client_name}{current.client_email&&<> · {current.client_email}</>}</p>
    <p><b>Due date:</b> <time dateTime={current.due_date}>{current.due_date}</time></p>
    <ul>{current.lines.map((line,i)=><li key={i}><span>{line.description}<small>{line.quantity} × {dollars(line.unit_cents)}</small></span><b>{dollars(line.quantity*line.unit_cents)}</b></li>)}</ul>
    <p className={styles.total}>Total (USD) <strong>{dollars(current.total_cents)}</strong></p>
    {current.notes&&<p className={styles.notes}>{current.notes}</p>}
    <div className={styles.noPrint}><PrintDraft /></div>
  </article>;
  return <main className={"shell "+styles.invoicePage}>
    <header className={styles.noPrint}>
      <nav><Link href="/">CoOperative</Link><Link href="/client-invoices/projects">Project Reports</Link><Link href="/client-invoices">New draft</Link></nav>
      <p className="eyebrow">Owner workspace</p>
      <h1>Client Invoices</h1>
      <p>Draft invoices for website management, hosting, and maintenance. Client emails and live payments are off.</p>
      {q.stripe==="checked"&&current&&<p role="status">Stripe payment status checked.</p>}
      {q.stripe==="created"&&current&&<p role="status">Test link is ready. Nothing was emailed.</p>}
      {q.recorded==="1"&&record&&<p role="status">Invoice record saved. No email or payment was sent.</p>}
      {q.project_saved==="1"&&current&&<p role="status">Project assignment saved.</p>}
      {q.saved==="1"&&current&&<p role="status">Draft saved. Nothing was sent.</p>}
    </header>
    <div className={styles.layout}>
      <aside className={styles.noPrint}>
        <h2>Invoices and drafts</h2>
        {list.data.length ? <ul>{list.data.map(row=><li key={row.id}><Link aria-current={current?.id===row.id?"page":undefined}
          href={"/client-invoices?draft="+row.id+(offset?"&page="+offset/20:"")}><span>{row.client_name}</span><small>{dollars(row.total_cents)} · Due {row.due_date}</small>
          {listRecords.has(row.id)&&<small>{listRecords.get(row.id)?.invoice_number} · {recordLabels[listRecords.get(row.id)?.status as RecordStatus]}{listRecords.get(row.id)?.mode==="sandbox"?" (sandbox)":""}</small>}</Link></li>)}</ul> : <p>No drafts on this page.</p>}
        {offset>0&&<Link href={"/client-invoices?page="+(offset/20-1)}>Newer drafts</Link>}
        {list.data.length===20&&<Link href={"/client-invoices?page="+(offset/20+1)}>Older drafts</Link>}
      </aside>
      <section className={styles.noPrint} aria-label="Invoice editor">
        <h2>{(payment||record)?"Saved draft locked":current?"Edit draft":"New draft"}</h2>
        {payment||record?<p>This draft is locked {record?"to preserve the invoice record":"for sandbox testing"}. Create a new draft if you want to change the amount.</p>:
          <InvoiceEditor key={current?current.id+":"+current.revision:blank.id} draft={current??blank}/>}
      </section>
      {current&&<section className={styles.noPrint+" "+styles.payment} aria-label="Project assignment">
        <h2>Project assignment</h2>
        {assignments?.projects.length?<ProjectLinkForm key={current.id+":"+assignments.selected} id={current.id} choices={assignments.projects} selected={assignments.selected}/>:
         <p><Link href="/client-invoices/projects">Add or view projects</Link></p>}
      </section>}
      {current&&!payment&&<section className={styles.noPrint+" "+styles.payment} aria-label="Stripe invoice record">
        {external?.error?<><h2>Track a Stripe invoice</h2><p>Invoice records are temporarily unavailable.</p></>:
        <ExternalInvoicePanel key={current.id+":"+String(record?.revision??0)} id={current.id} revision={current.revision} amount={current.total_cents} record={record}/>}
      </section>}
      {current&&sandboxPreview&&!record&&<section className={styles.noPrint+" "+styles.payment} aria-label="Stripe sandbox">
        <SandboxPanel id={current.id} revision={current.revision} payment={payment} available={available}/>
      </section>}
      {preview}
    </div>
  </main>;
}
