import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseDraft, dollars, isDraftId } from "../lib/client-invoices/draft.ts";

function sample(...rows) {
  const f = new FormData();
  for (const [k,v] of Object.entries({client_name:"  Test only  ",client_email:"sample@example.test",due_date:"2028-02-29",notes:"Demo",total_cents:"1",owner_id:"untrusted"})) f.set(k,v);
  for (const [description,quantity,unit] of rows) {
    f.append("description",description);f.append("quantity",quantity);f.append("unit",unit);
  }
  return f;
}
test("calculates dollars exactly and ignores client-supplied totals and owner",()=>{
  const {draft}=parseDraft(sample(["Support","3","19.99"],["Hosting","1","0.39"],["","",""]));
  assert.equal(draft.total_cents,6036);
  assert.equal(draft.client_name,"Test only");
  assert.equal(dollars(draft.total_cents),"$60.36");
  assert.equal("owner_id" in draft,false);
});
test("validates calendar, amount, quantities, limits and incomplete rows",()=>{
  for (const [qty,price] of [["0","19"],["1.5","19"],["1","1e3"],["1","-1"],["1","19.999"],["1","0"],["999","9999999"],["","20"]]) {
    assert.ok(parseDraft(sample(["Test",qty,price])).error);
  }
  const f=sample(["Support","1","20"]);
  f.set("due_date","2027-02-29");assert.ok(parseDraft(f).error);
  assert.ok(parseDraft(sample(...Array.from({length:13},()=>["Test","1","20"]))).error);
  assert.ok(!isDraftId(["invalid"]));
});
test("both invoice entry points enforce owner access and owner-scoped queries",()=>{
  const text=(p)=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
  for(const p of ["app/client-invoices/page.tsx","app/client-invoices/actions.ts"]){
    const s=text(p);
    assert.match(s,/owner.kind !== "owner"/);
    assert.match(s,/\.eq\("owner_id", owner.id\)/);
    assert.doesNotMatch(s,/stripe\.|resend\.|sendInvoice/);
  }
  assert.match(text("app/client-invoices/actions.ts"),/\.eq\("revision", Number\(revision\)\)/);
  assert.match(text("lib/client-invoices/server.ts"),/canAccessMainCooperative\(identity.userId\)/);
  assert.match(text("supabase/migrations/20261204024537_client_invoice_drafts.sql"),/from public, anon, authenticated, service_role/i);
});
