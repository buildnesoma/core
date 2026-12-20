/**
 * Validate a declarative workflow. This is a local reference engine:
 * it does not execute an agent, spend tokens, or settle funds.
 */
export function createWorkGraph({ goal, budget, tasks }) {
  if (typeof goal !== "string" || !goal.trim()) throw new TypeError("goal is required");
  if (!Number.isSafeInteger(budget) || budget < 0) throw new TypeError("invalid budget");
  if (!Array.isArray(tasks) || !tasks.length) throw new TypeError("tasks are required");
  const byId = new Map();
  let allocated = 0;
  for (const task of tasks) {
    const { id, capability, units, dependsOn = [] } = task;
    if (typeof id !== "string" || !id.trim() || byId.has(id)) throw new Error("invalid or duplicate task id");
    if (typeof capability !== "string" || !capability.trim()) throw new Error("capability is required");
    if (!Number.isSafeInteger(units) || units < 0) throw new Error("invalid task budget");
    if (!Array.isArray(dependsOn) || dependsOn.some(d => typeof d !== "string") || new Set(dependsOn).size !== dependsOn.length) throw new Error("invalid dependencies");
    allocated += units;
    if (allocated > budget) throw new Error("allocated units exceed budget");
    byId.set(id, { id, capability, units, dependsOn: [...dependsOn] });
  }
  for (const task of byId.values()) {
    for (const dep of task.dependsOn) if (!byId.has(dep)) throw new Error(`unknown dependency: ${dep}`);
  }
  const visiting = new Set(), visited = new Set(), order = [];
  function visit(id) {
    if (visiting.has(id)) throw new Error("cyclic dependencies");
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dep of byId.get(id).dependsOn) visit(dep);
    visiting.delete(id);
    visited.add(id); order.push(id);
  }
  for (const id of byId.keys()) visit(id);
  return Object.freeze({
    goal: goal.trim(), budget, allocated, remaining: budget - allocated,
    order: Object.freeze(order),
    tasks: Object.freeze([...byId.values()].map(t => Object.freeze({ ...t, dependsOn: Object.freeze(t.dependsOn) })))
  });
}

export function readyTasks(graph, completed = []) {
  const done = new Set(completed);
  const known = new Set(graph.tasks.map(t => t.id));
  for (const id of done) if (!known.has(id)) throw new Error(`unknown completed task: ${id}`);
  for (const task of graph.tasks) {
    if (done.has(task.id) && !task.dependsOn.every(d => done.has(d))) throw new Error(`completion violates dependencies: ${task.id}`);
  }
  return graph.tasks.filter(t => !done.has(t.id) && t.dependsOn.every(d => done.has(d)));
}

/** Match declared capabilities; no network calls or reputation claims. */
export function routeReadyTasks(graph, agents, completed = []) {
  if (!Array.isArray(agents)) throw new TypeError("agents must be an array");
  return readyTasks(graph, completed).map(task => ({
    task: task.id,
    capability: task.capability,
    candidates: agents.filter(a => Array.isArray(a.capabilities) && a.capabilities.includes(task.capability)).map(a => a.id)
  }));
}
