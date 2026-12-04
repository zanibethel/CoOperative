import test from "node:test";
import assert from "node:assert/strict";
import {splitEvenly,parseCostAllocation} from "../lib/client-invoices/allocations.ts";
const id=n=>"10000000-0000-4000-8000-"+String(n).padStart(12,"0");
test("equal overhead splits conserve cents, including the rounding remainder",()=>{
 const six=Array.from({length:6},(_,i)=>id(i+1));
 const rows=splitEvenly(2000,six);
 assert.deepEqual(rows.map(r=>r.amount_cents),[334,334,333,333,333,333]);
 assert.equal(rows.reduce((a,r)=>a+r.amount_cents,0),2000);
 assert.equal(splitEvenly(100,[id(1),id(1)]),null);
 assert.equal(splitEvenly(1,six),null);
});
test("the editor validates IDs, positive exact amounts, unique projects, and a split basis",()=>{
 const f=new FormData();f.set("basis","  Shared plan  ");
 f.append("split_project",id(1));f.append("split_amount","3.34");
 f.append("split_project",id(2));f.append("split_amount","3.33");
 assert.deepEqual(parseCostAllocation(f),{basis:"Shared plan",rows:[{project_id:id(1),amount_cents:334},{project_id:id(2),amount_cents:333}],total:667});
 f.append("split_project",id(1));f.append("split_amount","50");assert.equal(parseCostAllocation(f),null);
 assert.deepEqual(parseCostAllocation(new FormData()),{basis:"",rows:[],total:0});
});
