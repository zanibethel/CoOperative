"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isDraftId } from "@/lib/client-invoices/draft";
import { projectInput,costInput,reportMonth,revision,text,projectsTable,costsTable,linksTable } from "@/lib/client-invoices/projects";
import { clientInvoiceOwner } from "@/lib/client-invoices/server";
import { parseCostAllocation } from "@/lib/client-invoices/allocations";

type FormResult={error?:string};
const report="/client-invoices/projects";
function reportUrl(project:string,month:string){
 return report+"?project="+project+(month?"&month="+month:"")+"&saved=1";
}
export async function saveProject(_previous:FormResult,form:FormData):Promise<FormResult> {
 const owner=await clientInvoiceOwner();
 if(owner.kind!=="owner")return {error:"Only the owner can save projects."};
 const id=text(form,"id"), rev=revision(text(form,"revision"));
 if(!isDraftId(id)||rev===null)return {error:"Reopen this project and try again."};
 const result=projectInput(form);
 if(!result.value)return {error:result.error};
 const table=owner.db.from(projectsTable);
 const saved=rev===0
  ?await table.insert({...result.value,id,owner_id:owner.id}).select("id").maybeSingle()
  :await table.update({...result.value,revision:rev+1}).eq("id",id).eq("owner_id",owner.id).eq("revision",rev).select("id").maybeSingle();
 if(saved.error?.code==="23505")return {error:"You already have a project with that name or this project was already saved."};
 if(saved.error||!saved.data)return {error:"Could not save. Reopen this project and try again."};
 revalidatePath(report);
 redirect(reportUrl(id,reportMonth(text(form,"month"))));
}
export async function saveCost(_previous:FormResult,form:FormData):Promise<FormResult> {
 const owner=await clientInvoiceOwner();
 if(owner.kind!=="owner")return {error:"Only the owner can save costs."};
 const id=text(form,"id"),project=text(form,"project_id"),rev=revision(text(form,"revision"));
 if(!isDraftId(id)||!isDraftId(project)||rev===null)return {error:"Reopen this project and try again."};
 const result=costInput(form);
 if(!result.value)return {error:result.error};
 const table=owner.db.from(costsTable);
 const saved=rev===0
  ?await table.insert({...result.value,id,project_id:project,owner_id:owner.id}).select("id").maybeSingle()
  :await table.update({...result.value,revision:rev+1}).eq("id",id).eq("project_id",project).eq("owner_id",owner.id).eq("revision",rev).select("id").maybeSingle();
 if(saved.error?.code==="23514")return {error:"Reduce the split first before lowering the original bill amount."};
 if(saved.error||!saved.data)return {error:"Could not save. Reopen the project to check whether this cost already changed."};
 revalidatePath(report);
 redirect(reportUrl(project,reportMonth(text(form,"month"))));
}
export async function linkInvoice(_previous:FormResult,form:FormData):Promise<FormResult>{
 const owner=await clientInvoiceOwner();
 if(owner.kind!=="owner")return {error:"Only the owner can link this invoice."};
 const draft=text(form,"id"),project=text(form,"project_id");
 if(!isDraftId(draft)||(project&&!isDraftId(project)))return {error:"Choose a valid project."};
 const table=owner.db.from(linksTable);
 // Composite foreign keys prevent any link across owners. Unassign only removes the tag.
 const result=project?await table.upsert({draft_id:draft,owner_id:owner.id,project_id:project},{onConflict:"draft_id,owner_id"}):
  await table.delete().eq("draft_id",draft).eq("owner_id",owner.id);
 if(result.error)return {error:"Couldn’t link the invoice. Check that the project is yours."};
 revalidatePath(report);
 revalidatePath("/client-invoices");
 redirect("/client-invoices?draft="+draft+"&project_saved=1");
}

export async function saveCostSplit(_previous:FormResult,form:FormData):Promise<FormResult>{
 const owner=await clientInvoiceOwner();
 if(owner.kind!=="owner")return {error:"Only the owner can allocate this bill."};
 const id=text(form,"id"),project=text(form,"project_id"),rev=revision(text(form,"revision"));
 if(!isDraftId(id)||!isDraftId(project)||rev===null||rev===0)return {error:"Reopen the bill and try again."};
 const split=parseCostAllocation(form);
 if(!split)return {error:"Choose different projects, enter positive USD shares, and describe the split."};
 const {data:cost,error:readError}=await owner.db.from(costsTable).select("amount_cents,revision")
  .eq("id",id).eq("project_id",project).eq("owner_id",owner.id).maybeSingle();
 if(readError||!cost||cost.revision!==rev)return {error:"This bill changed or is no longer available. Reopen it."};
 if(split.total>cost.amount_cents)return {error:"The shares can’t exceed the original bill."};
 const {data,error}=await owner.db.rpc("replace_client_cost_allocations",{
  input_owner:owner.id,input_cost:id,input_revision:rev,input_basis:split.basis,input_shares:split.rows,
 });
 if(error||data!==true)return {error:"The split couldn’t be saved. Check the projects and reopen the bill if it changed."};
 revalidatePath(report);
 redirect(reportUrl(project,reportMonth(text(form,"month")))+"&cost="+id);
}
