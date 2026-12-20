import test from "node:test";
import assert from "node:assert/strict";
import { createWorkGraph, readyTasks, routeReadyTasks } from "../src/work-graph.mjs";
const task = (id, dependsOn = [], units = 1) => ({ id, dependsOn, units, capability: id });
const input = tasks => ({ goal: "Validate graph", budget: 10, tasks });

test("validates a DAG and returns dependency order", () => {
  const g = createWorkGraph(input([task("verify", ["build"]), task("research"), task("build", ["research"])]));
  assert.deepEqual(g.order, ["research", "build", "verify"]);
  assert.equal(g.allocated, 3);
  assert.equal(g.remaining, 7);
});
test("independent tasks can be ready together", () => {
  const g = createWorkGraph(input([task("a"), task("b"), task("c", ["a", "b"])]));
  assert.deepEqual(readyTasks(g).map(t => t.id), ["a", "b"]);
  assert.deepEqual(readyTasks(g, ["a", "b"]).map(t => t.id), ["c"]);
});
test("rejects cycles", () => assert.throws(() => createWorkGraph(input([task("a", ["b"]), task("b", ["a"])])), /cyclic/));
test("rejects duplicate IDs", () => assert.throws(() => createWorkGraph(input([task("a"),task("a")])), /duplicate/));
test("rejects unknown dependencies", () => assert.throws(() => createWorkGraph(input([task("a", ["b"])])), /unknown dependency/));
test("rejects excess allocation", () => assert.throws(() => createWorkGraph(input([task("a", [], 11)])), /exceed budget/));
test("rejects out-of-order completion", () => {
  const g = createWorkGraph(input([task("a"), task("b", ["a"])]));
  assert.throws(() => readyTasks(g, ["b"]), /violates dependencies/);
});
test("matches only ready tasks to declared capabilities", () => {
  const g = createWorkGraph(input([task("a"), task("b", ["a"])]));
  const agents = [{ id: "agent-a", capabilities: ["a"] }, { id: "agent-b", capabilities: ["b"] }];
  assert.deepEqual(routeReadyTasks(g, agents), [{ task: "a", capability: "a", candidates: ["agent-a"] }]);
});
