import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { observedPayment, type SandboxPayment } from "./sandbox";

export const paymentTable = "client_invoice_sandbox_payments";

export async function updateInvoiceStatus(
  db:SupabaseClient,payment:SandboxPayment,invoice:Stripe.Invoice,
) {
  if(!payment.stripe_invoice_id||payment.stripe_invoice_id!==invoice.id)throw new Error("No matching invoice record.");
  const state=observedPayment(invoice,payment);
  const prior=state.status==="open"?["preparing","open"]:
    state.status==="paid"?["preparing","open","uncollectible","paid"]:
    ["preparing","open",state.status];
  const {error}=await db.from(paymentTable)
    .update({...state,synchronized_at:new Date().toISOString()})
    .eq("draft_id",payment.draft_id).eq("owner_id",payment.owner_id)
    .eq("stripe_account",payment.stripe_account).eq("stripe_invoice_id",invoice.id)
    .in("status",prior).lte("amount_paid_cents",state.amount_paid_cents);
  if(error)throw new Error("Could not save payment status.");
}
