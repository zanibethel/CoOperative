"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isDraftId } from "@/lib/client-invoices/draft";
import { clientInvoiceOwner } from "@/lib/client-invoices/server";
import { prepareSandboxInvoice,sandboxSettings,sandboxStripe,verifySandboxAccount,type SandboxPayment } from "@/lib/client-invoices/sandbox";
import { paymentTable,updateInvoiceStatus } from "@/lib/client-invoices/sandbox-server";

export async function invoiceSandboxAction(_previous:{error?:string},form:FormData):Promise<{error?:string}> {
  const owner=await clientInvoiceOwner();
  if(owner.kind!=="owner")return {error:"This action is only available to the invoice owner."};
  const settings=sandboxSettings();
  if(!settings)return {error:"Stripe sandbox is not configured for this preview."};
  const draft=form.get("id"),rev=form.get("revision"),op=form.get("intent");
  if(!isDraftId(draft)||typeof rev!=="string"||!/^[1-9]\d{0,8}$/.test(rev)||(op!=="prepare"&&op!=="refresh"))
    return {error:"Open the saved draft and try again."};
  if(op==="prepare"&&form.get("confirm_sandbox")!=="on")
    return {error:"Confirm that you want a Stripe sandbox link."};
  try {
    const stripe=sandboxStripe(settings.key);
    await verifySandboxAccount(stripe,settings.account);
    const result=op==="prepare"
      ?await owner.db.rpc("claim_client_invoice_sandbox",{payment_draft:draft,payment_owner:owner.id,payment_revision:Number(rev),payment_account:settings.account}).maybeSingle()
      :await owner.db.from(paymentTable).select("*").eq("draft_id",draft).eq("owner_id",owner.id)
        .eq("stripe_account",settings.account).eq("draft_revision",Number(rev)).maybeSingle();
    if(result.error)throw new Error("Unable to open the sandbox record.");
    if(!result.data)return {error:"That draft changed, is unavailable, or belongs to a different sandbox."};
    const payment=result.data as SandboxPayment;
    const invoice=op==="prepare"
      ?await prepareSandboxInvoice(stripe,payment,async id=>{
        const {data,error}=await owner.db.from(paymentTable).update({stripe_invoice_id:id})
          .eq("draft_id",draft).eq("owner_id",owner.id).eq("stripe_account",settings.account)
          .or("stripe_invoice_id.is.null,stripe_invoice_id.eq."+id).select("stripe_invoice_id").maybeSingle();
        if(error||data?.stripe_invoice_id!==id)throw new Error("Could not register the Stripe invoice ID.");
        payment.stripe_invoice_id=id;
      })
      :payment.stripe_invoice_id?await stripe.invoices.retrieve(payment.stripe_invoice_id):null;
    if(!invoice)return {error:"The Stripe link is still being prepared. Resume setup first."};
    await updateInvoiceStatus(owner.db,payment,invoice);
  } catch {
    return {error:op==="prepare"?"Could not create the test link. No email was sent. Reopen this draft and resume the existing attempt.":"Could not sync Stripe’s latest status. Try again shortly."};
  }
  revalidatePath("/client-invoices");
  redirect("/client-invoices?draft="+draft+(op==="refresh"?"&stripe=checked":"&stripe=created"));
}
