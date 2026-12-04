"use client";

import { useActionState, useState } from "react";
import { dollars } from "@/lib/client-invoices/draft";
import type { SandboxStatus } from "@/lib/client-invoices/sandbox";
import { invoiceSandboxAction } from "./payment-actions";
import styles from "./invoice.module.css";

type PaymentView={ status:SandboxStatus; link:string|null; paid:number };
const labels:Record<SandboxStatus,string>={preparing:"Preparing",open:"Open / awaiting test payment",paid:"Paid (sandbox)",void:"Void",uncollectible:"Uncollectible"};

export function SandboxPanel({id,revision,payment,available}:{id:string;revision:number;payment:PaymentView|null;available:boolean}) {
  const [state,action,pending]=useActionState(invoiceSandboxAction,{});
  const [copied,setCopied]=useState(false);
  const [copyError,setCopyError]=useState(false);
  const prepare=!payment||payment.status==="preparing";
  const link=payment?.link;
  return <>
    <h2>Stripe sandbox payment</h2>
    <p>No real charges or automatic emails. Stripe sees only sample names and the line amounts, not your client’s details.</p>
    {!available?<p>Stripe sandbox isn’t connected to this preview yet.</p>:<>
      {payment&&<p><strong>{labels[payment.status]}</strong>{payment.paid>0&&<> · {dollars(payment.paid)} recorded</>}</p>}
      {link&&payment?.status==="open"&&<div className={styles.sandboxLinks}>
        <a href={link} rel="noreferrer" target="_blank">Open test payment page</a>
        <button type="button" onClick={async()=>{
          try {await navigator.clipboard.writeText(link);setCopied(true);setCopyError(false);}
          catch {setCopyError(true);}
        }}>{copied?"Test link copied":"Copy test payment link"}</button>
        {copyError&&<p role="alert">Couldn’t copy the link. Open the test payment page instead.</p>}
      </div>}
      <form action={action} className={styles.editor}>
        <input type="hidden" name="id" value={id}/>
        <input type="hidden" name="revision" value={revision}/>
        <input type="hidden" name="intent" value={prepare?"prepare":"refresh"}/>
        {prepare&&<label className={styles.sandboxConsent}><input type="checkbox" name="confirm_sandbox" required/> Create a test-only link and lock this saved draft for the test.</label>}
        <button type="submit" disabled={pending}>{pending?"Working…":prepare?(payment?"Resume test link setup":"Create test payment link"):"Refresh payment status"}</button>
        {state.error&&<p role="alert">{state.error}</p>}
      </form>
    </>}
  </>;
}
