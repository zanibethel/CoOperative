import test from "node:test";
import assert from "node:assert/strict";
import { checkInvoiceSandbox, sandboxSecret } from "../scripts/check-client-invoice-sandbox.mjs";
const checkout = "https://invoice.stripe.com/i/test-fixture";
const fake = (overrides = {}) => {
  const calls = [];
  const f = (name, payload) => async (...args) => {
    calls.push([name, ...args]);
    return { livemode:false, ...payload, ...overrides[name] };
  };
  const stripe = {
    balance:{retrieve:f("balance",{})},
    customers:{create:f("customer",{id:"cus_fake"})},
    invoices:{
      create:f("create",{id:"in_fake",status:"draft",hosted_invoice_url:null}),
      finalizeInvoice:f("finalize",{status:"open",hosted_invoice_url:checkout,amount_due:6050}),
      pay:f("pay",{status:"paid",amount_paid:6050,amount_remaining:0}),
      retrieve:f("retrieve",{status:"paid"}),
    },
    invoiceItems:{create:f("line",{})},
    paymentMethods:{attach:f("attach",{id:"pm_fixture"})},
  };
  return {stripe,calls};
};
test("only Stripe test secret keys are accepted",()=>{
  for(const value of [undefined,"sk_live_fake","rk_live_fake","pk_test_fake","whsec_fake"])assert.throws(()=>sandboxSecret(value));
  assert.equal(sandboxSecret("rk_test_fake"),"rk_test_fake");
});
test("checks provider mode before writes, a draft before finalization, and paid amount",async()=>{
  const {stripe,calls}=fake();
  const results=await checkInvoiceSandbox(stripe,async url=>assert.equal(url.href,checkout));
  assert.deepEqual(results,{sandbox:true,hostedPageChecked:true,amountPaidCents:6050,status:"paid",sent:false});
  assert.deepEqual(calls.map(c=>c[0]),["balance","customer","create","line","line","finalize","attach","pay","retrieve"]);
  assert.equal(calls[1][1].email,"invoice-sandbox-qa@example.com");
  assert.equal(calls[2][1].auto_advance,false);
  assert.equal(calls[7][2].paid_out_of_band,false);
  assert.equal(new Set(calls.slice(1,8).map(c=>c.at(-1).idempotencyKey)).size,7);
});
test("live balances and unexpected hosted page domains stop the test",async()=>{
  const live=fake({balance:{livemode:true}});
  await assert.rejects(checkInvoiceSandbox(live.stripe,async()=>{}));
  assert.equal(live.calls.length,1);
  const rogue=fake({finalize:{hosted_invoice_url:"https://example.com/invoice"}});
  await assert.rejects(checkInvoiceSandbox(rogue.stripe,async()=>{}));
  assert.equal(rogue.calls.some(c=>c[0]==="pay"),false);
});
