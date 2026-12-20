import { executeWorkGraph, verifyJournal } from "../src/index.mjs";
const definition={goal:"Summarize a supplied dataset",budget:100,tasks:[
 {id:"inspect",capability:"inspect",units:25},
 {id:"analyze",capability:"analyze",units:30,dependsOn:["inspect"]},
 {id:"compose",capability:"compose",units:30,dependsOn:["analyze"]},
 {id:"verify",capability:"verify",units:15,dependsOn:["compose"]}
]};
const report=await executeWorkGraph(definition,{adapters:{
 inspect: async()=>({unitsUsed:10,output:{values:[14,20,26]}}),
 analyze: async({dependencies})=>{const v=dependencies.inspect.values;return {unitsUsed:12,output:{mean:v.reduce((a,b)=>a+b,0)/v.length,count:v.length}}},
 compose: async({dependencies})=>({unitsUsed:8,output:{summary:"Mean of "+dependencies.analyze.count+" supplied observations: "+dependencies.analyze.mean}}),
 verify: async({dependencies})=>({unitsUsed:4,output:{accepted:dependencies.compose.summary==="Mean of 3 supplied observations: 20"}})
},accept:async({task,output})=>task.id!=="verify"||output.accepted===true});
console.log(JSON.stringify({status:report.status,unitsUsed:report.unitsUsed,tasks:report.tasks,journalValid:verifyJournal(report.events),journalHead:report.journalHead},null,2));
