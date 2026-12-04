type OwnerScope = { VERCEL_ENV?:string; NODE_ENV?:string; COOP_CLIENT_INVOICES_OWNER_ID?:string };
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

// Authorization also requires the existing CoOperative platform owner check.
// A deployment with no known environment or a missing production pin fails closed.
export function invoiceIdentityAllowed(userId:string, env:OwnerScope=process.env){
 if(!uuid.test(userId))return false;
 const pinned=env.COOP_CLIENT_INVOICES_OWNER_ID?.trim();
 if(pinned)return uuid.test(pinned)&&pinned.toLowerCase()===userId.toLowerCase();
 if(env.VERCEL_ENV==="preview")return true;
 return !env.VERCEL_ENV&&(env.NODE_ENV==="development"||env.NODE_ENV==="test");
}
