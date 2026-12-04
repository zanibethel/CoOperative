import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { invoiceIdentityAllowed } from "../lib/client-invoices/owner-scope.ts";
const zac="10000000-0000-4000-8000-000000000001";
const other="10000000-0000-4000-8000-000000000002";
test("production restricts invoices to the single designated owner",()=>{
 const production={VERCEL_ENV:"production",COOP_CLIENT_INVOICES_OWNER_ID:zac};
 assert.equal(invoiceIdentityAllowed(zac,production),true);
 assert.equal(invoiceIdentityAllowed(other,production),false);
 assert.equal(invoiceIdentityAllowed("zac@example.test",production),false);
 for(const env of [{VERCEL_ENV:"production"},{VERCEL_ENV:"production",COOP_CLIENT_INVOICES_OWNER_ID:"invalid"},{NODE_ENV:"production"},{VERCEL_ENV:"custom"}])assert.equal(invoiceIdentityAllowed(zac,env),false);
});
test("existing owner checks remain mandatory; home and shared server guard use the same allowlist",()=>{
 assert.equal(invoiceIdentityAllowed(zac,{VERCEL_ENV:"preview"}),true);
 assert.equal(invoiceIdentityAllowed(other,{VERCEL_ENV:"preview",COOP_CLIENT_INVOICES_OWNER_ID:zac}),false);
 const file=(p)=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 assert.match(file("lib/client-invoices/server.ts"),/!invoiceIdentityAllowed\(identity.userId\) \|\| !\(await canAccessMainCooperative\(identity.userId\)\)/);
 assert.match(file("app/page.tsx"),/mainAccess && identity && invoiceIdentityAllowed\(identity.userId\)/);
});
