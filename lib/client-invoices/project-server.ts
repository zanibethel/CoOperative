import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { projectsTable,linksTable } from "./projects";

export async function invoiceProjectControls(db:SupabaseClient,owner:string,draft:string){
 const [projects,link]=await Promise.all([
  db.from(projectsTable).select("id,name").eq("owner_id",owner).order("name").limit(500),
  db.from(linksTable).select("project_id").eq("owner_id",owner).eq("draft_id",draft).maybeSingle(),
 ]);
 return projects.error||link.error?null:{projects:projects.data??[],selected:link.data?.project_id??""};
}
