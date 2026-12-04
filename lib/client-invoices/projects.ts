import { dollarsToCents } from "./draft.ts";

export const projectsTable="client_invoice_projects";
export const costsTable="client_invoice_project_costs";
export const linksTable="client_invoice_project_links";
export const cadences={once:"One-time",monthly:"Monthly",annual:"Annual"} as const;
export const categories={hosting:"Hosting",domain:"Domain",email:"Email",software:"Software",contractor:"Contractor",fees:"Payment fees",other:"Other"} as const;
export type Cadence=keyof typeof cadences;
export type CostCategory=keyof typeof categories;
export const text=(form:FormData,k:string)=>{const v=form.get(k);return typeof v==="string"?v.trim():"";};
export const revision=(s:string)=>/^(0|[1-9]\d{0,8})$/.test(s)?Number(s):null;
export function validDay(s:string) {
 if(!/^20\d{2}-\d{2}-\d{2}$/.test(s))return false;
 const d=new Date(s+"T00:00:00Z");
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
}
export function reportMonth(s:unknown) {return typeof s==="string"&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(s)?s:"";}
export function period(s:unknown) {
 const month=reportMonth(s);
 if(!month)return {month,start:null,end:null};
 const [y,m]=month.split("-").map(Number);
 return {month,start:month+"-01",end:new Date(Date.UTC(y,m,1)).toISOString().slice(0,10)};
}
export function projectInput(form:FormData) {
 const name=text(form,"name"), price=text(form,"planned");
 const cadence=text(form,"cadence") as Cadence;
 const planned_cents=price?dollarsToCents(price):null;
 if(!name||name.length>100) return {error:"Enter a project name (up to 100 characters)."} as const;
 if(price&&(planned_cents===null||planned_cents>100000000||!Object.hasOwn(cadences,cadence)))
  return {error:"Enter a valid USD planned charge and billing schedule."} as const;
 return {value:{name,planned_cents,cadence:planned_cents===null?null:cadence}} as const;
}
export function costInput(form:FormData) {
 const description=text(form,"description"), cost_date=text(form,"cost_date");
 const category=text(form,"category") as CostCategory;
 const amount_cents=dollarsToCents(text(form,"amount"));
 if(!description||description.length>160||!validDay(cost_date)||!Object.hasOwn(categories,category)||
   amount_cents===null||amount_cents<1||amount_cents>100000000)
  return {error:"Enter a date, category, short description, and a positive USD cost."} as const;
 return {value:{description,cost_date,category,amount_cents,excluded:form.get("excluded")==="on"}} as const;
}
