import Stripe from "stripe";

export type SandboxStatus = "preparing" | "open" | "paid" | "void" | "uncollectible";
export type SandboxPayment = {
  draft_id: string; owner_id: string; draft_revision: number; line_amounts: number[];
  amount_cents: number; stripe_account: string; stripe_invoice_id: string | null;
  checkout_url: string | null; status: SandboxStatus; amount_paid_cents: number; created_at: string;
};

export function sandboxWebhookSettings(env=process.env) {
  const account=env.COOP_INVOICING_SANDBOX_ACCOUNT?.trim();
  const signingSecret=env.COOP_INVOICING_SANDBOX_WEBHOOK_SECRET?.trim();
  if(env.VERCEL_ENV!=="preview"||env.COOP_INVOICING_SANDBOX_ENABLED!=="true"||
    !account||!/^acct_[A-Za-z0-9]+$/.test(account)||
    !signingSecret||!/^whsec_[A-Za-z0-9]+$/.test(signingSecret)) return null;
  return {account,signingSecret};
}
export function sandboxSettings(env=process.env) {
  const webhook=sandboxWebhookSettings(env);
  const key=env.COOP_INVOICING_SANDBOX_KEY?.trim();
  return webhook&&key&&/^rk_test_[A-Za-z0-9]+$/.test(key)?{key,...webhook}:null;
}
export const sandboxStripe = (key: string) => new Stripe(key,{
  timeout:10000,maxNetworkRetries:1,httpClient:Stripe.createFetchHttpClient(),appInfo:{name:"CoOperative Client Invoices Sandbox"},
});
const verifyMode = (input:{livemode:boolean}) => {
  if(input.livemode!==false) throw new Error("Stripe did not return test mode.");
};
export async function verifySandboxAccount(stripe:Stripe, account:string) {
  const [owner,balance]=await Promise.all([stripe.accounts.retrieveCurrent(),stripe.balance.retrieve()]);
  verifyMode(balance);
  if(owner.id!==account) throw new Error("Wrong Stripe sandbox.");
}
export function checkedInvoice(invoice:Stripe.Invoice,payment:SandboxPayment) {
  verifyMode(invoice);
  if((payment.stripe_invoice_id&&payment.stripe_invoice_id!==invoice.id)||invoice.metadata?.coop_sandbox_draft!==payment.draft_id||invoice.currency!=="usd")
    throw new Error("Stripe returned an unexpected invoice.");
  return invoice;
}
export function hostedSandboxLink(value:string|null) {
  if(!value||value.length>=2048)return null;
  try {
    const u=new URL(value);
    return u.origin==="https://invoice.stripe.com"&&u.pathname.startsWith("/i/")&&!u.username&&!u.password ?u.href:null;
  } catch {return null;}
}
export function observedPayment(invoice:Stripe.Invoice,payment:SandboxPayment) {
  checkedInvoice(invoice,payment);
  if(!invoice.status||invoice.status==="draft"||invoice.total!==payment.amount_cents)
    throw new Error("Stripe amount or status does not match the saved draft.");
  if(invoice.status==="paid"&&(invoice.amount_paid!==payment.amount_cents||invoice.amount_remaining!==0))
    throw new Error("Stripe did not confirm the full amount.");
  const checkout_url=hostedSandboxLink(invoice.hosted_invoice_url ?? null);
  if(invoice.status==="open"&&!checkout_url)throw new Error("Stripe link did not pass validation.");
  return {status:invoice.status,amount_paid_cents:invoice.amount_paid,checkout_url};
}
const retryWindowMs=20*60*60*1000;
export async function prepareSandboxInvoice(stripe:Stripe,payment:SandboxPayment,rememberId:(id:string)=>Promise<void>,now=Date.now()) {
  const scope="coop:client-invoice:sandbox:"+payment.draft_id+":"+payment.draft_revision;
  const opts=(part:string)=>({idempotencyKey:scope+":"+part});
  let invoice:Stripe.Invoice|null=payment.stripe_invoice_id
    ? checkedInvoice(await stripe.invoices.retrieve(payment.stripe_invoice_id),payment):null;
  if(invoice&&invoice.status!=="draft")return invoice;
  const age=now-Date.parse(payment.created_at);
  if(!Number.isFinite(age)||age>retryWindowMs)throw new Error("The safe sandbox retry window ended.");
  if(!invoice){
    const customer=await stripe.customers.create({name:"CoOperative Invoice QA (fictional)",email:"invoice-sandbox-qa@example.com"},opts("customer"));
    verifyMode(customer);
    invoice=checkedInvoice(await stripe.invoices.create({
      customer:customer.id,collection_method:"send_invoice",auto_advance:false,days_until_due:14,
      pending_invoice_items_behavior:"exclude",description:"TEST ONLY: website-management services",
      metadata:{coop_sandbox_draft:payment.draft_id},
    },opts("invoice")),payment);
    await rememberId(invoice.id);
    if(invoice.status!=="draft")return invoice;
  }
  const customer=typeof invoice.customer==="string"?invoice.customer:invoice.customer?.id;
  if(!customer)throw new Error("Stripe sandbox invoice has no customer.");
  for(const [index,amount] of payment.line_amounts.entries()){
    const line=await stripe.invoiceItems.create({
      invoice:invoice.id,customer,currency:"usd",amount,description:"Sample website service "+(index+1),
    },opts("line-"+index));
    verifyMode(line);
  }
  const draft=checkedInvoice(await stripe.invoices.retrieve(invoice.id),payment);
  if(draft.status!=="draft")return draft;
  if(draft.total!==payment.amount_cents)throw new Error("Stripe draft total did not match.");
  return checkedInvoice(await stripe.invoices.finalizeInvoice(invoice.id,{auto_advance:false},opts("finalize")),payment);
}
