import "server-only";
import { invoiceIdentityAllowed } from "./owner-scope";
import { unstable_noStore as noStore } from "next/cache";
import { authenticatedIdentity } from "@/lib/supabase/auth";
import { canAccessMainCooperative } from "@/lib/ai/main-cooperative-access";
import { createAdminSupabaseClient } from "@/lib/supabase-admin";

export async function clientInvoiceOwner() {
  noStore();
  const identity = await authenticatedIdentity();
  if (!identity) return { kind: "signed-out" } as const;
  if (!invoiceIdentityAllowed(identity.userId) || !(await canAccessMainCooperative(identity.userId))) return { kind: "denied" } as const;
  return { kind: "owner", id: identity.userId, db: createAdminSupabaseClient() } as const;
}
