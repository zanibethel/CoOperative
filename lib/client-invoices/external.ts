export const recordModes = ["sandbox","live"] as const;
export const recordStatuses = ["open","paid","void","uncollectible"] as const;
export type RecordMode = typeof recordModes[number];
export type RecordStatus = typeof recordStatuses[number];
export const recordLabels:Record<RecordStatus,string> = {
 open:"Open / unpaid", paid:"Paid", void:"Void", uncollectible:"Uncollectible",
};
export const externalTable = "client_invoice_external_records";

export function normalizeInvoiceUrl(raw:string,mode:RecordMode) {
 if(!raw||raw.length>1600)return null;
 try {
  const url=new URL(raw);
  if(url.origin!=="https://invoice.stripe.com"||url.username||url.password||
   !/^\/i\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/?$/.test(url.pathname))return null;
  if(url.pathname.split("/").some(part=>part.startsWith("test_"))!==(mode==="sandbox"))return null;
  url.hash="";
  return url.href;
 }catch{return null;}
}

export function parseExternalRecord(form:FormData) {
 const get=(name:string)=>{const v=form.get(name);return typeof v==="string"?v.trim():"";};
 const invoice_number=get("invoice_number").toUpperCase();
 if(!/^[A-Z0-9][A-Z0-9._-]{1,63}$/.test(invoice_number))return {error:"Enter the Stripe invoice number (for example, ABCD-0001)."} as const;
 const mode=get("mode") as RecordMode;
 const status=get("status") as RecordStatus;
 if(!recordModes.includes(mode)||!recordStatuses.includes(status))return {error:"Choose an invoice mode and payment status."} as const;
 const raw=get("invoice_url");
 const invoice_url=raw?normalizeInvoiceUrl(raw,mode):null;
 if(raw&&!invoice_url)return {error:"Use a Stripe-hosted invoice link that matches the selected mode."} as const;
 return {record:{invoice_number,mode,status,invoice_url}} as const;
}
