import test from "node:test";
import assert from "node:assert/strict";
import { projectInput,costInput,period } from "../lib/client-invoices/projects.ts";
const form=(args)=>{const f=new FormData();for(const [k,v] of Object.entries(args))f.set(k,v);return f;};
test("price and cost are exact USD cents with an explicit billing schedule",()=>{
 assert.deepEqual(projectInput(form({name:"  Site A ",planned:"75.05",cadence:"monthly"})).value,{name:"Site A",planned_cents:7505,cadence:"monthly"});
 assert.deepEqual(projectInput(form({name:"Site B",planned:""})).value,{name:"Site B",planned_cents:null,cadence:null});
 assert.ok(projectInput(form({name:"Site C",planned:"1.001",cadence:"once"})).error);
 assert.deepEqual(costInput(form({description:"Domain",category:"domain",cost_date:"2028-02-29",amount:"12.03",excluded:"on"})).value,
 {description:"Domain",category:"domain",cost_date:"2028-02-29",amount_cents:1203,excluded:true});
 assert.ok(costInput(form({description:"Domain",category:"domain",cost_date:"2027-02-29",amount:"12.03"})).error);
});
test("month filtering uses a half-open calendar interval",()=>{
 assert.deepEqual(period("2026-12"),{month:"2026-12",start:"2026-12-01",end:"2027-01-01"});
 assert.deepEqual(period(["2026-12"]),{month:"",start:null,end:null});
 assert.equal(period("2026-13").start,null);
});
