import test from "node:test";
import assert from "node:assert/strict";
import { normalizeInvoiceUrl,parseExternalRecord } from "../lib/client-invoices/external.ts";
const fixture="https://invoice.stripe.com/i/acct_123/test_sample?s=ap";
test("only the exact HTTPS Stripe invoice origin and matching mode are accepted",()=>{
 assert.equal(normalizeInvoiceUrl(fixture,"sandbox"),fixture);
 assert.equal(normalizeInvoiceUrl(fixture,"live"),null);
 assert.equal(normalizeInvoiceUrl("https://invoice.stripe.com/i/acct_123/live_sample","live"),"https://invoice.stripe.com/i/acct_123/live_sample");
 for(const url of ["https://invoice.stripe.com.evil.tld/i/test_sample","https://invoice.stripe.com@evil.tld/i/test_sample","https://x@invoice.stripe.com/i/test_sample","javascript:alert(1)","http://invoice.stripe.com/i/test_sample","https://invoice.stripe.com/not-an-invoice","https://invoice.stripe.com/i/%74est_sample"])
  assert.equal(normalizeInvoiceUrl(url,"sandbox"),null);
});
test("records are clearly manual, normalize number, and do not trust amounts or owner from the browser",()=>{
 const form=new FormData();
 for(const [k,v] of Object.entries({invoice_number:" abcd-0001 ",mode:"sandbox",status:"paid",invoice_url:fixture,owner_id:"wrong",amount_cents:"1"}))form.set(k,v);
 const output=parseExternalRecord(form);
 assert.deepEqual(output.record,{invoice_number:"ABCD-0001",mode:"sandbox",status:"paid",invoice_url:fixture});
 form.set("invoice_url","");assert.equal(parseExternalRecord(form).record.invoice_url,null);
 form.set("status","processor-confirmed");assert.ok(parseExternalRecord(form).error);
});
