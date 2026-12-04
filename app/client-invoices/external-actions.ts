"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isDraftId } from "@/lib/client-invoices/draft";
import { parseExternalRecord } from "@/lib/client-invoices/external";
import { clientInvoiceOwner } from "@/lib/client-invoices/server";

export async function saveExternalInvoiceRecord(_state:{error?:string},form:FormData):Promise<{error?:string}> {
 const owner=await clientInvoiceOwner();
 if(owner.kind!=="owner")return {error:"Only the owner can save this invoice record."};
 const id=form.get("id"),draftRev=form.get("draft_revision"),recordRev=form.get("record_revision");
 if(!isDraftId(id)||typeof draftRev!=="string"||!/^[1-9]\d{0,8}$/.test(draftRev)
   ||typeof recordRev!=="string"||!/^(0|[1-9]\d{0,8})$/.test(recordRev))
  return {error:"Reopen the saved draft and try again."};
 if(recordRev==="0"&&form.get("confirm_total")!=="on")
  return {error:"Confirm you checked the Stripe total against this saved draft."};
 const result=parseExternalRecord(form);
 if(!result.record)return {error:result.error};
 const {data,error}=await owner.db.rpc("save_client_invoice_external_record",{
  input_draft:id,input_owner:owner.id,input_draft_revision:Number(draftRev),input_record_revision:Number(recordRev),
  input_number:result.record.invoice_number,input_mode:result.record.mode,input_status:result.record.status,input_url:result.record.invoice_url,
 }).maybeSingle();
 if(error?.code==="23505")return {error:"That Stripe invoice number is already recorded in this account."};
 if(error)return {error:"CoOperative couldn’t save the record. No payment or email was sent."};
 if(!data)return {error:"The invoice changed, is unavailable, or already has an app-created sandbox payment. Reopen the draft."};
 revalidatePath("/client-invoices");
 redirect("/client-invoices?draft="+id+"&recorded=1");
}
