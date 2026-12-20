import test from "node:test";
import assert from "node:assert/strict";
import { executeWorkGraph, verifyJournal, digest } from "../src/index.mjs";
const task=(id,dependsOn=[],units=5)=>({id,capability:id,dependsOn,units});
const graph={goal:"Compose a brief",budget:15,tasks:[task("research"),task("analysis"),task("compose",["research","analysis"])]};
const result=(output,unitsUsed=2)=>({output,unitsUsed});
test("executes independent tasks and passes accepted dependency output",async()=>{
 const r=await executeWorkGraph(graph,{adapters:{research:async()=>result({source:"local fixture"}),analysis:async()=>result({finding:42}),compose:async({dependencies})=>result({finding:dependencies.analysis.finding,source:dependencies.research.source})}});
 assert.equal(r.status,"succeeded");assert.equal(r.unitsUsed,6);assert.deepEqual(r.tasks.compose.output,{finding:42,source:"local fixture"});assert.ok(verifyJournal(r.events));assert.equal(r.journalHead,r.events.at(-1).hash);
});
test("rejects excessive reported units and blocks dependent tasks",async()=>{
 const r=await executeWorkGraph(graph,{adapters:{research:async()=>result({},6),analysis:async()=>result({}),compose:async()=>result({})}});
 assert.equal(r.tasks.research.state,"failed");assert.equal(r.tasks.compose.state,"blocked");assert.equal(r.tasks.analysis.state,"succeeded");assert.equal(r.status,"incomplete");
});
test("acceptance policy rejects output without dispatching dependent task",async()=>{
 const r=await executeWorkGraph(graph,{adapters:{research:async()=>result({}),analysis:async()=>result({}),compose:async()=>result({})},accept:async({task})=>task.id!=="research"});
 assert.equal(r.tasks.research.state,"failed");assert.equal(r.tasks.compose.state,"blocked");
});
test("detects tampering with event journal",async()=>{
 const r=await executeWorkGraph(graph,{adapters:{research:async()=>result({}),analysis:async()=>result({}),compose:async()=>result({})}});r.events[1].type="changed";assert.equal(verifyJournal(r.events),false);
});
test("canonical result digest is independent of property order",()=>assert.equal(digest({z:1,a:2}),digest({a:2,z:1})));
