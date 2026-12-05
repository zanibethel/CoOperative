"use client";

import { type FormEvent, useRef, useState } from "react";
import Link from "next/link";
import LocalAiChat from "../local-ai/LocalAiChat";
import { dollars, unitInput } from "@/lib/client-invoices/draft";
import type { BillingSummary, ReviewDraft } from "@/lib/client-invoices/chat";
import styles from "./billing-chat.module.css";

type Choice = {id:string;name:string};
type Answer = {message?:string;choices?:Choice[];summary?:BillingSummary;review?:ReviewDraft;draftUrl?:string;error?:string};
type Turn = {id:number;ask:string;answer:Answer};

export default function ChatWorkspace({billingPilot}:{billingPilot:boolean}) {
  const [billing,setBilling] = useState(false);
  if(!billing) return <LocalAiChat onProjectBilling={billingPilot ? () => setBilling(true) : undefined}/>;
  return <>
    <div className={styles.switcher}>
      <button type="button" onClick={() => setBilling(false)}>Back to CoOperative Chat</button>
    </div>
    <BillingChat/>
  </>;
}

function BillingChat() {
  const [message,setMessage] = useState("");
  const [month,setMonth] = useState("");
  const [turns,setTurns] = useState<Turn[]>([]);
  const [preparing,setPreparing] = useState<{summary:BillingSummary;id:number}|null>(null);
  const [review,setReview] = useState<ReviewDraft|null>(null);
  const [saved,setSaved] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const active = useRef(false);
  const serial = useRef(0);

  async function act(input:object) {
    const res = await fetch("/api/client-invoices/chat",{method:"POST",cache:"no-store",
      headers:{"Content-Type":"application/json"},body:JSON.stringify(input)});
    const data = await res.json() as Answer;
    if(!res.ok) throw new Error(data.error ?? "Project billing is unavailable.");
    return data;
  }

  async function run(work:()=>Promise<void>) {
    if(active.current) return;
    active.current = true; setBusy(true); setError("");
    try { await work(); }
    catch(e) { setError(e instanceof Error ? e.message : "Project billing is unavailable."); }
    finally { active.current = false; setBusy(false); }
  }

  function ask(askText:string,selected?:string) {
    if(!askText.trim() || active.current) return;
    void run(async () => {
      const answer = await act({action:"ask",message:askText,project:selected,month:month||undefined});
      const id=++serial.current;
      setTurns(t => [...t,{id,ask:askText,answer}]);
      setMessage(""); setReview(null); setSaved("");
      setPreparing(answer.summary?.offeredDraft ? {summary:answer.summary,id} : null);
    });
  }

  function prepare(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(!preparing) return;
    const fields = new FormData(e.currentTarget);
    const summary = preparing.summary;
    void run(async () => {
      const result = await act({action:"review",project:summary.project.id,month:summary.month,
        client:fields.get("client"),amount:fields.get("amount"),due:fields.get("due")});
      setSaved(""); setReview(result.review ?? null);
    });
  }

  function approve() {
    if(!review) return;
    void run(async () => {
      const result = await act({action:"approve",token:review.token});
      setSaved(result.draftUrl ?? ""); setReview(null); setPreparing(null);
    });
  }

  return <section className={styles.panel} aria-label="Project billing chat">
    <h1>Project billing chat</h1>
    <p>Private owner tools. Look up logged costs and prepare website-management invoice drafts. Nothing is sent or charged.</p>
    {!turns.length && <button type="button" disabled={busy} onClick={() => setMessage("Show Camp Rise Again’s costs and draft this month’s website-management invoice.")}>Try an example</button>}
    <div aria-live="polite">{turns.map(({id,ask:question,answer}) => <article className={styles.turn} key={id}>
      <p className={styles.question}><strong>You:</strong> {question}</p>
      {answer.message && <p>{answer.message}</p>}
      {answer.choices?.length ? <div className={styles.choices}>
        {answer.choices.map(p => <button type="button" key={p.id} disabled={busy} onClick={() => ask(question,p.id)}>{p.name}</button>)}
      </div> : null}
      {answer.summary && <Summary summary={answer.summary} />}
    </article>)}</div>
    <form className={styles.form} onSubmit={e => {e.preventDefault();ask(message);}}>
      <label>Ask about a project<textarea value={message} maxLength={500} rows={2} required onChange={e => setMessage(e.target.value)} placeholder="Show costs for Camp Rise Again" /></label>
      <label>Report month (optional)<input type="month" value={month} onChange={e => setMonth(e.target.value)} /></label>
      <button type="submit" disabled={busy || !message.trim()}>Ask</button>
    </form>
    {preparing && !review && <form key={preparing.id} className={styles.form} onSubmit={prepare}>
      <h2>Prepare a draft for {preparing.summary.project.name}</h2>
      <p>{preparing.summary.project.cadence === "monthly" && (preparing.summary.project.planned_cents ?? 0) > 0 ?
        "The monthly planned charge is filled in for review. Edit it if needed." : "Enter what you agreed to charge. Costs aren’t used as the invoice price."}</p>
      <label>Bill to<input name="client" required maxLength={120} defaultValue={preparing.summary.project.name} /></label>
      <label>Website-management charge in USD<input name="amount" required inputMode="decimal" maxLength={10}
        defaultValue={preparing.summary.project.cadence === "monthly" && (preparing.summary.project.planned_cents ?? 0) > 0 ?
          unitInput(preparing.summary.project.planned_cents!) : ""} /></label>
      <label>Due date<input name="due" type="date" required /></label>
      <button disabled={busy}>Review draft</button>
    </form>}
    {review && <section className={styles.form} aria-label="Review invoice draft">
      <h2>Review before saving</h2>
      <dl>
        <dt>Project</dt><dd>{review.project}</dd>
        <dt>Bill to</dt><dd>{review.client}</dd>
        <dt>Line item</dt><dd>{review.description}</dd>
        <dt>Due</dt><dd>{review.due}</dd>
        <dt>Draft total</dt><dd>{dollars(review.total)}</dd>
      </dl>
      <button type="button" disabled={busy} onClick={approve}>Approve and save draft</button>
      <button type="button" disabled={busy} onClick={() => {setReview(null);setError("");}}>Back to draft details</button>
    </section>}
    {busy && <p role="status">Working…</p>}
    {error && <p role="alert">{error}</p>}
    {saved && <p role="status"><Link href={saved}>Open the saved draft</Link>. Nothing was sent or charged.</p>}
  </section>;
}

function Summary({summary}:{summary:BillingSummary}) {
  return <div>
    <p><strong>{summary.project.name}: {dollars(summary.total)} in logged costs</strong> ({summary.month || "all dates"}). Unverified and estimate entries are excluded.</p>
    {summary.shared.length > 0 && <ul>{summary.shared.map((row,i) => <li key={i}>
      <strong>{dollars(row.share)}</strong> of {dollars(row.full)} · {row.label} · {row.date} · {row.project}
      {row.basis && <small className={styles.basis}>{row.basis}</small>}
    </li>)}</ul>}
    {summary.sharedCount > summary.shared.length && <p>Showing {summary.shared.length} of {summary.sharedCount} shared costs.</p>}
    <Link href={summary.reportUrl}>Open Project Reports</Link>
  </div>;
}
