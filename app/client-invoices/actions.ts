"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isDraftId, parseDraft } from "@/lib/client-invoices/draft";
import { clientInvoiceOwner } from "@/lib/client-invoices/server";

export type SaveState = { error?: string };
export async function saveInvoiceDraft(_previous: SaveState, form: FormData): Promise<SaveState> {
  const owner = await clientInvoiceOwner();
  if (owner.kind !== "owner") return { error: "This action is only available to a CoOperative owner." };
  const id = form.get("id"), revision = form.get("revision");
  if (!isDraftId(id) || typeof revision !== "string" || !/^(0|[1-9]\d{0,8})$/.test(revision))
    return { error: "Open the invoice again and retry." };
  const parsed = parseDraft(form);
  if (!parsed.draft) return { error: parsed.error };
  const drafts = owner.db.from("client_invoice_drafts");
  // The privileged client never trusts an owner ID supplied by a browser.
  const result = revision === "0"
    ? await drafts.insert({ ...parsed.draft, id, owner_id: owner.id }).select("id").single()
    : await drafts.update({ ...parsed.draft, revision: Number(revision) + 1, updated_at: new Date().toISOString() })
      .eq("id", id).eq("owner_id", owner.id).eq("revision", Number(revision)).select("id").maybeSingle();
  if (result.error?.code === "23505" || (!result.error && !result.data))
    return { error: "This draft was already saved or changed. Reopen it from the draft list first." };
  if (result.error?.code === "23514") return { error: "This draft is locked because it is linked to an invoice. Start a new draft to make changes." };
  if (result.error) return { error: "The draft could not be saved. No invoice was sent." };
  revalidatePath("/client-invoices");
  redirect("/client-invoices?draft=" + id + "&saved=1");
}
