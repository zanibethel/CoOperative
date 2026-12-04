import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { clientInvoiceOwner } from "@/lib/client-invoices/server";
import { billingIntent, monthFromMessage, parseChatDraft, projectMatches, type BillingProject, type BillingSummary } from "@/lib/client-invoices/chat";
import { pilotKey, signChatDraft, verifyChatDraft } from "@/lib/client-invoices/chat-approval";
import { period, projectsTable, reportMonth } from "@/lib/client-invoices/projects";
import type { CostShare } from "@/lib/client-invoices/allocations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const body = z.discriminatedUnion("action",[
  z.object({action:z.literal("ask"), message:z.string().trim().min(1).max(500), project:z.string().uuid().optional(), month:z.string().max(7).optional()}),
  z.object({action:z.literal("review"), project:z.string().uuid(), client:z.string().trim().max(120), amount:z.string().trim().max(10), due:z.string().max(10), month:z.string().max(7)}),
  z.object({action:z.literal("approve"), token:z.string().min(1).max(2400)}),
]);
const reply = (data:unknown,status=200) => NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const problem = (error:string,status:number) => reply({error},status);

export async function POST(request:NextRequest) {
  // In addition to authenticated same-origin cookies, reject cross-site form/fetch requests.
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const fetchSite = request.headers.get("sec-fetch-site");
  const allowed = host && (origin === `https://${host}` || (!process.env.VERCEL_ENV && origin === `http://${host}`));
  const browserSameOrigin = (origin === null || origin === "null") && fetchSite === "same-origin";
  if((!allowed && !browserSameOrigin) || (fetchSite && fetchSite !== "same-origin") ||
      !request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
    return problem("Not available for this request.",403);
  try {
    const owner = await clientInvoiceOwner();
    const key = owner.kind === "owner" ? pilotKey(owner.id) : null;
    if(owner.kind !== "owner" || !key) return problem("Project billing chat is not available.",404);
    const decoded = body.safeParse(await request.json().catch(() => null));
    if(!decoded.success) return problem("Check your billing request and try again.",400);
    const input = decoded.data;
    if(input.action === "approve") {
      const approved = verifyChatDraft(input.token,owner.id,key);
      if(!approved) return problem("This review expired or is invalid. Review the draft again.",400);
      const {draft} = parseChatDraft(approved);
      if(!draft) return problem("This review is no longer valid.",400);
      const saved = await owner.db.rpc("save_owner_chat_invoice_draft",{
        input_owner:owner.id,input_project:approved.project,input_draft:approved.draft,
        input_client:draft.client_name,input_due:draft.due_date,input_description:draft.lines[0].description,input_total:draft.total_cents,
      });
      if(saved.error || saved.data !== true) return problem("Could not confirm the save. Retry this approval to check without creating a second draft.",503);
      revalidatePath("/client-invoices");
      revalidatePath("/client-invoices/projects");
      return reply({draftUrl:"/client-invoices?draft=" + approved.draft + "&saved=1"});
    }

    if(input.action === "review") {
      if(input.month && !reportMonth(input.month)) return problem("Use YYYY-MM for the billing month.",400);
      const {draft,error} = parseChatDraft(input);
      if(!draft) return problem(error ?? "Check the draft details.",400);
      const project = await owner.db.from(projectsTable).select("id,name").eq("owner_id",owner.id).eq("id",input.project).maybeSingle();
      if(project.error) return problem("Projects are temporarily unavailable.",503);
      if(!project.data) return problem("That project is not available.",404);
      const token = signChatDraft({owner:owner.id,project:project.data.id,draft:randomUUID(),client:draft.client_name,
        due:draft.due_date,amount:input.amount,month:input.month,expires:Date.now()+15*60_000},key);
      return reply({review:{client:draft.client_name,due:draft.due_date,description:draft.lines[0].description,
        total:draft.total_cents,project:project.data.name,token}});
    }

    const intent = billingIntent(input.message);
    if(intent.blocked) return reply({message:"I can prepare a draft here, but I can’t send an invoice or collect payment."});
    if(!intent.costs && !intent.draft) return reply({message:"Try “Show costs for Camp Rise Again” or “Draft this month’s invoice for Camp Rise Again.”"});
    const selectedMonth = input.month ?? monthFromMessage(input.message);
    if(selectedMonth === null || (selectedMonth && !reportMonth(selectedMonth))) return reply({message:"Choose one report month using the month field (YYYY-MM), then ask again."});
    const {month,start,end} = period(selectedMonth);
    const projects = await owner.db.from(projectsTable).select("id,name,planned_cents,cadence").eq("owner_id",owner.id).order("name").limit(500);
    if(projects.error) return problem("Projects are temporarily unavailable.",503);
    const all = (projects.data ?? []) as BillingProject[];
    const matches = input.project ? all.filter(p => p.id === input.project) : projectMatches(input.message,all);
    if(matches.length !== 1) return reply({message:matches.length ? "Which project should I use?" : "Choose a project or use its full name.",
      choices:(matches.length ? matches : all).map(p => ({id:p.id,name:p.name}))});
    const project = matches[0];
    const [report,shares] = await Promise.all([
      owner.db.rpc("read_client_project_report_v2",{report_owner:owner.id,report_start:start,report_end:end}).eq("project_id",project.id).maybeSingle(),
      owner.db.rpc("read_client_cost_shares",{report_owner:owner.id,local_project:project.id,report_start:start,report_end:end,selected_cost:null},{count:"exact"})
        .eq("target_id",project.id).eq("excluded",false).limit(8),
    ]);
    if(report.error || !report.data || shares.error) return problem("Project costs are temporarily unavailable.",503);
    const summary:BillingSummary = {
      project,month,total:Number((report.data as {cost_cents:number}).cost_cents),sharedCount:shares.count ?? 0,
      shared:((shares.data ?? []) as CostShare[]).map(x => ({label:x.label,date:x.expense_date,project:x.source_name,
        full:Number(x.full_cents),share:Number(x.share_cents),basis:x.basis})),
      reportUrl:"/client-invoices/projects?project="+project.id+(month?"&month="+month:""),offeredDraft:intent.draft,
    };
    return reply({summary});
  } catch {
    return problem("Project billing is temporarily unavailable. No invoice was sent.",503);
  }
}
