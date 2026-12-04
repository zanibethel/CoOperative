"use client";

import { useActionState,useState } from "react";
import { dollars } from "@/lib/client-invoices/draft";
import { recordLabels,type RecordMode,type RecordStatus } from "@/lib/client-invoices/external";
import { saveExternalInvoiceRecord } from "./external-actions";
import styles from "./invoice.module.css";

export type ExternalRecordView={revision:number;invoice_number:string;mode:RecordMode;status:RecordStatus;invoice_url:string|null;amount_cents:number;updated_at:string};

export function ExternalInvoicePanel({id,revision,amount,record}:{id:string;revision:number;amount:number;record:ExternalRecordView|null}) {
 const [state,action,pending]=useActionState(saveExternalInvoiceRecord,{});
 const [mode,setMode]=useState<RecordMode>(record?.mode??"sandbox");
 const [number,setNumber]=useState(record?.invoice_number??"");
 const [url,setUrl]=useState(record?.invoice_url??"");
 const [status,setStatus]=useState<RecordStatus>(record?.status??"open");
 return <>
  <h2>Track a Stripe invoice</h2>
  <p>Save a private record of an invoice you created in Stripe or in chat. This does not send an invoice, charge a client, or sync with Stripe.</p>
  {record&&<>
   <p><strong>{record.invoice_number}</strong> · {record.mode==="live"?"Live Stripe invoice":"Sandbox invoice"} · {recordLabels[record.status]} (manually recorded) · {dollars(record.amount_cents)}</p>
   {record.invoice_url&&<p><a href={record.invoice_url} target="_blank" rel="noreferrer">Open saved Stripe invoice</a></p>}
  </>}
  <form action={action} className={styles.editor}>
   <input type="hidden" name="id" value={id}/>
   <input type="hidden" name="draft_revision" value={revision}/>
   <input type="hidden" name="record_revision" value={record?.revision??0}/>
   <div className={styles.details}>
    <label>Stripe invoice number<input name="invoice_number" maxLength={64} placeholder="ABCD-0001" value={number} onChange={e=>setNumber(e.target.value)} required/></label>
    <label>Stripe invoice link (optional)<input name="invoice_url" type="url" maxLength={1600} placeholder="https://invoice.stripe.com/i/…" value={url} onChange={e=>setUrl(e.target.value)}/></label>
    <label>Stripe mode<select name="mode" value={mode} onChange={e=>setMode(e.target.value as RecordMode)}><option value="sandbox">Sandbox / test</option><option value="live">Live</option></select></label>
    <label>Recorded status<select name="status" value={status} onChange={e=>setStatus(e.target.value as RecordStatus)}>{Object.entries(recordLabels).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label>
   </div>
   {!record&&<label className={styles.sandboxConsent}><input name="confirm_total" type="checkbox" required/> I checked that the Stripe invoice matches this draft’s {dollars(amount)} total. Saving the record locks the draft.</label>}
   {state.error&&<p role="alert">{state.error}</p>}
   <button type="submit" disabled={pending}>{pending?"Saving…":record?"Update invoice record":"Save invoice record"}</button>
  </form>
 </>;
}
