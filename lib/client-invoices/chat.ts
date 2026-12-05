import { parseDraft } from "./draft.ts";
import { reportMonth } from "./projects.ts";

export type BillingProject = {id:string; name:string; planned_cents:number|null; cadence:string|null};
const words = (s:string) => s.normalize("NFKD").replace(/\p{Mark}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();

export function projectMatches(message:string, projects:BillingProject[]) {
  const sentence = " " + words(message) + " ";
  const matched = projects.filter(p => {
    const name = words(p.name);
    return name && sentence.includes(" " + name + " ");
  });
  return matched.filter(p => !matched.some(q => q !== p && (" " + words(q.name) + " ").includes(" " + words(p.name) + " ") && words(q.name).length > words(p.name).length));
}

export function billingIntent(message:string) {
  return {
    costs:/\b(costs?|expenses?|spent|spend)\b/i.test(message),
    draft:/\b(invoice|draft|bill(?:ing)?)\b/i.test(message) && /\b(draft|create|prepare|make)\b/i.test(message),
    blocked:/\b(send|email|collect|finalize|charge the (?:card|client)|charge my (?:card|client))\b/i.test(message),
  };
}

export function monthFromMessage(message:string, now = new Date()) {
  const explicit = [...new Set(message.match(/\b20\d{2}-\d{2}\b/g) ?? [])];
  if (explicit.length) return explicit.length === 1 ? reportMonth(explicit[0]) || null : null;
  const last = /\b(?:last|previous) month\b/i.test(message);
  const current = /\b(?:this|current) month(?:\b|'s)/i.test(message);
  if(last && current) return null;
  if(last || current) return new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-(last ? 1 : 0),1)).toISOString().slice(0,7);
  return "";
}

export function parseChatDraft(fields:{client:string; amount:string; due:string; month:string}) {
  const form = new FormData();
  form.set("client_name",fields.client);
  form.set("due_date",fields.due);
  form.set("description","Website management" + (fields.month ? " (" + fields.month + ")" : ""));
  form.set("quantity","1");
  form.set("unit",fields.amount);
  return parseDraft(form);
}

export type BillingCost = {label:string; date:string; project:string; full:number; share:number; basis:string};
export type BillingSummary = {
  project:BillingProject; month:string; total:number; shared:BillingCost[]; sharedCount:number;
  reportUrl:string; offeredDraft:boolean;
};
export type ReviewDraft = {client:string; due:string; description:string; total:number; project:string; token:string};
