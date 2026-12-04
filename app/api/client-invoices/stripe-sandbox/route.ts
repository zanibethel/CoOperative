import Stripe from "stripe";
import { createAdminSupabaseClient } from "@/lib/supabase-admin";
import { sandboxSettings,sandboxWebhookSettings,sandboxStripe,verifySandboxAccount,type SandboxPayment } from "@/lib/client-invoices/sandbox";
import { paymentTable,updateInvoiceStatus } from "@/lib/client-invoices/sandbox-server";

export const runtime="nodejs";
const events=new Set(["invoice.finalized","invoice.paid","invoice.payment_failed","invoice.payment_succeeded","invoice.voided","invoice.marked_uncollectible"]);

export async function POST(request:Request) {
  const webhook=sandboxWebhookSettings();
  if(!webhook)return new Response(null,{status:404});
  const signature=request.headers.get("stripe-signature");
  if(!signature)return new Response(null,{status:400});
  let event:Stripe.Event;
  try {
    event=Stripe.webhooks.constructEvent(await request.text(),signature,webhook.signingSecret);
  } catch {return new Response(null,{status:400});}
  if(event.livemode!==false||(event.account&&event.account!==webhook.account))
    return new Response(null,{status:400});
  if(!events.has(event.type))return new Response(null,{status:204});
  const id=(event.data.object as Stripe.Invoice).id;
  if(typeof id!=="string"||!/^in_[A-Za-z0-9]+$/.test(id))return new Response(null,{status:400});
  try {
    const db=createAdminSupabaseClient();
    const {data,error}=await db.from(paymentTable).select("*")
      .eq("stripe_invoice_id",id).eq("stripe_account",webhook.account).maybeSingle();
    if(error)throw error;
    if(!data)return new Response(null,{status:204});
    const settings=sandboxSettings();
    if(!settings)return new Response(null,{status:503});
    const stripe=sandboxStripe(settings.key);
    // Never derive payment status from a browser redirect or stale event payload.
    await verifySandboxAccount(stripe,settings.account);
    const invoice=await stripe.invoices.retrieve(id);
    await updateInvoiceStatus(db,data as SandboxPayment,invoice);
    return new Response(null,{status:204});
  } catch {
    return new Response(null,{status:503});
  }
}
