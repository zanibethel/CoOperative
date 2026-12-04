"use client";

import { useActionState, useState } from "react";
import { MAX_LINES, unitInput, type DraftLine } from "@/lib/client-invoices/draft";
import { saveInvoiceDraft } from "./actions";
import styles from "./invoice.module.css";

export type EditableDraft = {
 id: string; revision: number; client_name: string; client_email: string | null; due_date: string; notes: string; lines: DraftLine[];
};

const empty = () => ({ description: "", quantity: "", unit: "" });

export function InvoiceEditor({ draft }: { draft: EditableDraft }) {
  const [state, action, pending] = useActionState(saveInvoiceDraft, {});
  const [rows, setRows] = useState<Array<{key:number; description:string; quantity:string; unit:string}>>(() => draft.lines.length
    ? draft.lines.map((x, i) => ({ ...x, key: i, quantity: String(x.quantity), unit: unitInput(x.unit_cents) }))
    : [{ ...empty(), key: 0 }]);
  const [details, setDetails] = useState({client_name:draft.client_name, client_email:draft.client_email??"", due_date:draft.due_date, notes:draft.notes});
  const [nextKey, setNextKey] = useState(rows.length);
  const update = (key: number, field: "description" | "quantity" | "unit", value: string) =>
    setRows((items) => items.map((row) => row.key === key ? { ...row, [field]: value } : row));
  return (
    <form action={action} className={styles.editor}>
      <input type="hidden" name="id" value={draft.id} />
      <input type="hidden" name="revision" value={draft.revision} />
      <div className={styles.details}>
        <label>Client name<input name="client_name" required maxLength={120} value={details.client_name} onChange={e=>setDetails({...details,client_name:e.target.value})}/></label>
        <label>Client email (optional)<input name="client_email" type="email" maxLength={254} value={details.client_email} onChange={e=>setDetails({...details,client_email:e.target.value})}/></label>
        <label>Due date<input name="due_date" type="date" required value={details.due_date} onChange={e=>setDetails({...details,due_date:e.target.value})}/></label>
      </div>
      <fieldset className={styles.lines}>
        <legend>Line items (USD)</legend>
        {rows.map((line, i) => <div className={styles.line} key={line.key}>
          <label>Item {i + 1}<input name="description" maxLength={150} placeholder="Website maintenance" value={line.description} onChange={(e)=>update(line.key,"description",e.target.value)}/></label>
          <label>Qty<input name="quantity" inputMode="numeric" maxLength={3} placeholder="1" value={line.quantity} onChange={(e)=>update(line.key,"quantity",e.target.value)}/></label>
          <label>Unit price<input name="unit" inputMode="decimal" maxLength={10} placeholder="0.00" value={line.unit} onChange={(e)=>update(line.key,"unit",e.target.value)}/></label>
          {rows.length > 1 && <button type="button" aria-label={"Remove item " + (i + 1)} onClick={()=>setRows(items=>items.filter(x=>x.key!==line.key))}>Remove</button>}
        </div>)}
        {rows.length<MAX_LINES && <button type="button" onClick={()=>{setRows(items=>[...items,{...empty(),key:nextKey}]);setNextKey(nextKey+1);}}>Add item</button>}
      </fieldset>
      <label>Notes (optional)<textarea name="notes" maxLength={1000} rows={3} value={details.notes} onChange={e=>setDetails({...details,notes:e.target.value})}/></label>
      {state.error && <p role="alert">{state.error}</p>}
      <button type="submit" disabled={pending}>{pending ? "Saving…" : "Save draft"}</button>
      <p>Saving a draft never emails the client or charges them.</p>
    </form>
  );
}

export function PrintDraft() {
  return <button type="button" onClick={()=>window.print()}>Print / save draft PDF</button>;
}
