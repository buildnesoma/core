import { createWorkGraph, readyTasks, routeReadyTasks } from "../src/work-graph.mjs";

const graph = createWorkGraph({
  goal: "Produce a market brief",
  budget: 100,
  tasks: [
    { id: "research", capability: "research", units: 25 },
    { id: "analyze", capability: "analysis", units: 30, dependsOn: ["research"] },
    { id: "compose", capability: "writing", units: 30, dependsOn: ["analyze"] },
    { id: "verify", capability: "verification", units: 15, dependsOn: ["compose"] }
  ]
});

const agents = [
  { id: "research-adapter", capabilities: ["research"] },
  { id: "analysis-adapter", capabilities: ["analysis"] },
  { id: "writing-adapter", capabilities: ["writing"] },
  { id: "verification-adapter", capabilities: ["verification"] }
];

console.log(JSON.stringify({
  graph,
  initialReady: readyTasks(graph).map(t => t.id),
  routes: routeReadyTasks(graph, agents),
  nextReady: readyTasks(graph, ["research"]).map(t => t.id)
}, null, 2));
