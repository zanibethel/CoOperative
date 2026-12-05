import test from "node:test";
import assert from "node:assert/strict";
import {billingIntent,monthFromMessage,parseChatDraft,projectMatches} from "../lib/client-invoices/chat.ts";
import {pilotKey,signChatDraft,verifyChatDraft} from "../lib/client-invoices/chat-approval.ts";

const zac = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
const draft = "00000000-0000-4000-8000-000000000003";
const secret = "x".repeat(40);
const projects = ["CoOperative","Cooperative Stores / Ridge & Trail","Camp Rise Again"].map(name=>({name}));
test("combines cost and draft requests; sending isn't offered", () => {
  assert.deepEqual(billingIntent("Show Camp Rise Again’s costs and draft this month’s website-management invoice."),{costs:true,draft:true,blocked:false});
  assert.equal(billingIntent("Draft and send an invoice").blocked,true);
  assert.equal(billingIntent("What does this cost?").draft,false);
});
test("matches specific projects without choosing between multiple names", () => {
  assert.deepEqual(projectMatches("Show costs for Camp Rise Again’s website",projects),[projects[2]]);
  assert.deepEqual(projectMatches("Show Cooperative Stores / Ridge & Trail costs",projects),[projects[1]]);
  assert.deepEqual(projectMatches("Camp Rise Again and CoOperative expenses",projects),[projects[0],projects[2]]);
  assert.deepEqual(projectMatches("Cooperativeness",projects),[]);
});
test("resolves monthly reports without silently accepting conflicts", () => {
  const jan = new Date("2027-01-02T08:00:00Z");
  assert.equal(monthFromMessage("last month",jan),"2026-12");
  assert.equal(monthFromMessage("this month",jan),"2027-01");
  assert.equal(monthFromMessage("2026-11",jan),"2026-11");
  assert.equal(monthFromMessage("2026-13",jan),null);
  assert.equal(monthFromMessage("2026-11 vs 2026-12",jan),null);
});
test("draft validation never substitutes logged costs for a blank price", () => {
  const data = {client:"Camp Rise Again",amount:"35.01",due:"2026-12-18",month:"2026-12"};
  assert.deepEqual(parseChatDraft(data).draft.lines,[{description:"Website management (2026-12)",quantity:1,unit_cents:3501}]);
  assert.equal(parseChatDraft({...data,amount:""}).draft,undefined);
  assert.equal(parseChatDraft({...data,amount:"35.001"}).draft,undefined);
  assert.equal(parseChatDraft({...data,due:"2026-02-31"}).draft,undefined);
});
test("approval is bound to the exact draft, environment key and owner", () => {
  const input = {owner:zac,project:other,draft,client:"Camp",due:"2026-12-18",amount:"35.01",month:"2026-12",expires:200};
  const token = signChatDraft(input,secret);
  assert.deepEqual(verifyChatDraft(token,zac,secret,199),input);
  assert.equal(verifyChatDraft(token,other,secret,199),null);
  assert.equal(verifyChatDraft(token,zac,secret,200),null);
  assert.equal(verifyChatDraft(token,zac,secret+"!",199),null);
  const payload = Buffer.from(JSON.stringify({...input,amount:"100"})).toString("base64url");
  assert.equal(verifyChatDraft(payload+"."+token.split(".")[1],zac,secret,199),null);
});
test("pilot fails closed without preview, explicit owner pin, opt-in and key", () => {
  const env = {VERCEL_ENV:"preview",COOP_CHAT_INVOICE_PILOT_ENABLED:"1",COOP_CLIENT_INVOICES_OWNER_ID:zac,COOP_CHAT_INVOICE_APPROVAL_KEY:secret};
  assert.equal(pilotKey(zac,env),secret);
  assert.equal(pilotKey(other,env),null);
  assert.equal(pilotKey(zac,{...env,VERCEL_ENV:"production"}),null);
  assert.equal(pilotKey(zac,{...env,COOP_CLIENT_INVOICES_OWNER_ID:""}),null);
  assert.equal(pilotKey(zac,{...env,COOP_CHAT_INVOICE_APPROVAL_KEY:""}),null);
  assert.equal(pilotKey(zac,{...env,COOP_CHAT_INVOICE_PILOT_ENABLED:"0"}),null);
});

test("live pilot requires a separate production opt-in and the designated owner", () => {
  const env = {VERCEL_ENV:"production",COOP_CHAT_INVOICE_PRODUCTION_ENABLED:"1",COOP_CLIENT_INVOICES_OWNER_ID:zac,COOP_CHAT_INVOICE_APPROVAL_KEY:secret};
  assert.equal(pilotKey(zac,env),secret);
  assert.equal(pilotKey(other,env),null);
  assert.equal(pilotKey(zac,{...env,COOP_CHAT_INVOICE_PRODUCTION_ENABLED:"0",COOP_CHAT_INVOICE_PILOT_ENABLED:"1"}),null);
  assert.equal(pilotKey(zac,{...env,COOP_CLIENT_INVOICES_OWNER_ID:""}),null);
  assert.equal(pilotKey(zac,{...env,COOP_CHAT_INVOICE_APPROVAL_KEY:""}),null);
  assert.equal(pilotKey(zac,{...env,VERCEL_ENV:"preview"}),null);
  assert.equal(pilotKey(zac,{...env,VERCEL_ENV:""}),null);
});
