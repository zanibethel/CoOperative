import { createHmac, timingSafeEqual } from "node:crypto";
import { isDraftId } from "./draft.ts";

type Approval = {owner:string; project:string; draft:string; client:string; due:string; amount:string; month:string; expires:number};
const mac = (value:string,key:string) => createHmac("sha256",key).update("coop:invoice-chat:v1:" + value).digest();

export function signChatDraft(value:Approval,key:string) {
  const body = Buffer.from(JSON.stringify(value)).toString("base64url");
  return body + "." + mac(body,key).toString("base64url");
}

export function verifyChatDraft(token:string,owner:string,key:string,now = Date.now()):Approval|null {
  if(token.length > 2400 || !/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]{43}$/.test(token)) return null;
  const [body,signature] = token.split(".");
  const expected = mac(body,key);
  const given = Buffer.from(signature,"base64url");
  if(given.length !== expected.length || !timingSafeEqual(given,expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(body,"base64url").toString("utf8")) as Approval;
    if(data.owner !== owner || !isDraftId(data.project) || !isDraftId(data.draft) ||
      !Number.isSafeInteger(data.expires) || data.expires <= now ||
      [data.client,data.due,data.amount,data.month].some(s => typeof s !== "string")) return null;
    return data;
  } catch { return null; }
}

export function pilotKey(user:string,env = process.env) {
  const pin = env.COOP_CLIENT_INVOICES_OWNER_ID?.trim();
  const local = !env.VERCEL_ENV && (env.NODE_ENV === "development" || env.NODE_ENV === "test");
  const key = env.COOP_CHAT_INVOICE_APPROVAL_KEY?.trim();
  const enabled = env.VERCEL_ENV === "production"
    ? env.COOP_CHAT_INVOICE_PRODUCTION_ENABLED === "1"
    : (local || env.VERCEL_ENV === "preview") && env.COOP_CHAT_INVOICE_PILOT_ENABLED === "1";
  if (!enabled ||
      !pin || !isDraftId(pin) || pin.toLowerCase() !== user.toLowerCase() || !key || key.length < 32) return null;
  return key;
}
