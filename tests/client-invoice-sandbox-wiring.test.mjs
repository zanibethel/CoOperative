import Stripe from "stripe";
import test from "node:test";
import assert from "node:assert/strict";
import { sandboxSettings, sandboxWebhookSettings, hostedSandboxLink, observedPayment, prepareSandboxInvoice, verifySandboxAccount, sandboxStripe } from "../lib/client-invoices/sandbox.ts";
const env={VERCEL_ENV:"preview",COOP_INVOICING_SANDBOX_ENABLED:"true",COOP_INVOICING_SANDBOX_KEY:"rk_test_fixture",COOP_INVOICING_SANDBOX_ACCOUNT:"acct_fixture",COOP_INVOICING_SANDBOX_WEBHOOK_SECRET:"whsec_fixture"};
const url="https://invoice.stripe.com/i/test-fixture";
const row={draft_id:"draft",owner_id:"owner",draft_revision:1,line_amounts:[5050,1000],amount_cents:6050,stripe_account:"acct_fixture",
  stripe_invoice_id:null,checkout_url:null,status:"preparing",amount_paid_cents:0,created_at:"2026-12-04T00:00:00Z"};
const good=(status,other={})=>({id:"in_fixture",livemode:false,status,currency:"usd",metadata:{coop_sandbox_draft:"draft"},
  total:6050,amount_paid:status==="paid"?6050:0,amount_remaining:status==="paid"?0:6050,hosted_invoice_url:url,customer:"cus_fixture",...other});
const now=Date.parse("2026-12-04T02:00:00Z");
test("production, disabled previews, missing signing secrets and live keys can't use Stripe",()=>{
 assert.ok(sandboxSettings(env));
 for(const patch of [{VERCEL_ENV:"production"},{COOP_INVOICING_SANDBOX_ENABLED:"false"},{COOP_INVOICING_SANDBOX_KEY:"rk_live_bad"},{COOP_INVOICING_SANDBOX_WEBHOOK_SECRET:undefined},{COOP_INVOICING_SANDBOX_KEY:"sk_test_broad"}])
  assert.equal(sandboxSettings({...env,...patch}),null);
});
test("does not accept a different Stripe account or live object",async()=>{
 for(const [id,live] of [["acct_other",false],["acct_fixture",true]])await assert.rejects(verifySandboxAccount({
  accounts:{retrieveCurrent:async()=>({id})},balance:{retrieve:async()=>({livemode:live})},
 },"acct_fixture"));
 assert.equal(hostedSandboxLink("https://invoice.stripe.com.evil.test/i/x"),null);
 assert.equal(observedPayment(good("paid"),row).amount_paid_cents,6050);
 for(const patch of [{livemode:true},{amount_paid:0},{total:6049},{amount_remaining:1},{metadata:{}},{currency:"eur"}])
  assert.throws(()=>observedPayment(good("paid",patch),row));
});
test("link creation is idempotent, sends no client data/email, and finalizes only if amounts match",async()=>{
 const calls=[];
 const fake={
  customers:{create:async(...args)=>{calls.push(["customer",...args]);return {id:"cus_fixture",livemode:false};}},
  invoiceItems:{create:async(...args)=>{calls.push(["line",...args]);return {livemode:false};}},
  invoices:{
   create:async(...args)=>{calls.push(["create",...args]);return good("draft");},
   retrieve:async()=>good("draft"),
   finalizeInvoice:async(...args)=>{calls.push(["finalize",...args]);return good("open");},
  }
 };
 assert.equal((await prepareSandboxInvoice(fake,row,async id=>assert.equal(id,"in_fixture"),now)).status,"open");
 const first=calls.splice(0);
 assert.equal((await prepareSandboxInvoice(fake,row,async()=>{},now)).status,"open");
 assert.deepEqual(first,calls);
 assert.equal(calls[0][1].email,"invoice-sandbox-qa@example.com");
 assert.equal(calls[1][1].auto_advance,false);
 assert.equal(calls.at(-1)[2].auto_advance,false);
 assert.ok(calls.filter(x=>x[0]==="line").every(x=>x[1].description.startsWith("Sample")));
 fake.invoices.retrieve=async()=>good("draft",{total:1});
 await assert.rejects(prepareSandboxInvoice(fake,{...row,stripe_invoice_id:"in_fixture"},async()=>{},now));
 const prev=calls.length;
 await assert.rejects(prepareSandboxInvoice(fake,row,async()=>{},now+24*60*60*1000));
 assert.equal(calls.length,prev);
});
test("Stripe validates the signed raw invoice event and rejects changed body",()=>{
 const stripe=sandboxStripe(env.COOP_INVOICING_SANDBOX_KEY);
 const secret=env.COOP_INVOICING_SANDBOX_WEBHOOK_SECRET;
 const body=JSON.stringify({type:"invoice.paid",livemode:false,data:{object:{id:"in_fixture"}}});
 const header=stripe.webhooks.generateTestHeaderString({payload:body,secret});
 assert.equal(stripe.webhooks.constructEvent(body,header,secret).type,"invoice.paid");
 assert.throws(()=>stripe.webhooks.constructEvent(body+" ",header,secret));
});

test("a signed webhook can be staged without ever enabling payment creation",()=>{
 const staged={...env,COOP_INVOICING_SANDBOX_KEY:undefined};
 assert.equal(sandboxSettings(staged),null);
 assert.deepEqual(sandboxWebhookSettings(staged),{account:"acct_fixture",signingSecret:"whsec_fixture"});
 assert.equal(sandboxWebhookSettings({...staged,VERCEL_ENV:"production"}),null);
 const raw=JSON.stringify({type:"invoice.paid",livemode:false,data:{object:{id:"in_test"}}});
 const sig=Stripe.webhooks.generateTestHeaderString({payload:raw,secret:"whsec_fixture"});
 assert.equal(Stripe.webhooks.constructEvent(raw,sig,"whsec_fixture").type,"invoice.paid");
});
