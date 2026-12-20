import { createHash } from "node:crypto";
import { createWorkGraph } from "./work-graph.mjs";

function normalize(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) return value.map(normalize);
  if (typeof value === "object" && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
    return Object.fromEntries(Object.keys(value).sort().map(k => [k, normalize(value[k])]));
  }
  throw new TypeError("output must be JSON-compatible");
}
export function digest(value) {
  return createHash("sha256").update(JSON.stringify(normalize(value))).digest("hex");
}

export function verifyJournal(events) {
  if (!Array.isArray(events)) return false;
  let prior = null;
  for (let i = 0; i < events.length; i++) {
    const { hash, ...body } = events[i];
    if (body.sequence !== i || body.previous !== prior || hash !== digest(body)) return false;
    prior = hash;
  }
  return true;
}

/**
 * Execute a validated DAG using explicitly supplied local adapters.
 * Abstract units constrain reported usage, not actual external expenditure.
 * Acceptance is caller-defined. The journal is hash-linked, not signed.
 */
export async function executeWorkGraph(definition, { adapters = {}, accept = async () => true, concurrency = 4 } = {}) {
  if (!Number.isSafeInteger(concurrency) || concurrency < 1 || concurrency > 32) throw new TypeError("concurrency must be 1–32");
  if (typeof accept !== "function") throw new TypeError("accept must be a function");
  const graph = createWorkGraph(definition);
  const states = new Map(graph.tasks.map(t => [t.id, { state: "pending", unitsUsed: 0 }]));
  const events = [];
  function event(type, task, detail = {}) {
    const body = { sequence: events.length, previous: events.at(-1)?.hash ?? null, type, task, detail };
    events.push({ ...body, hash: digest(body) });
  }
  event("workflow.created", null, { graphDigest: digest(graph), allocated: graph.allocated });
  async function attempt(task) {
    let unitsUsed = 0;
    try {
      if (!Object.hasOwn(adapters, task.capability) || typeof adapters[task.capability] !== "function") throw new Error("no adapter for capability");
      const dependencies = Object.fromEntries(task.dependsOn.map(id => [id, states.get(id).output]));
      const result = await adapters[task.capability]({ goal: graph.goal, task, dependencies });
      if (!result || !Number.isSafeInteger(result.unitsUsed) || result.unitsUsed < 0 || result.unitsUsed > task.units)
        throw new Error("invalid reported unit usage");
      unitsUsed = result.unitsUsed;
      const output = normalize(result.output);
      const outputDigest = digest(output);
      const accepted = await accept({ task, output, outputDigest, dependencies });
      if (accepted !== true) throw new Error("output rejected by acceptance policy");
      return { state: "succeeded", unitsUsed, output, outputDigest };
    } catch (error) {
      return { state: "failed", unitsUsed, error: String(error?.message ?? error) };
    }
  }
  while ([...states.values()].some(s => s.state === "pending")) {
    const pending = graph.tasks.filter(t => states.get(t.id).state === "pending");
    for (const t of pending) {
      if (t.dependsOn.some(id => ["failed","blocked"].includes(states.get(id).state))) {
        states.set(t.id, { state: "blocked", unitsUsed: 0 });
        event("task.blocked", t.id);
      }
    }
    const ready = pending.filter(t => states.get(t.id).state === "pending" && t.dependsOn.every(id => states.get(id).state === "succeeded")).slice(0, concurrency);
    if (!ready.length) {
      if ([...states.values()].some(s => s.state === "pending")) continue;
      break;
    }
    for (const t of ready) { states.set(t.id, { state: "running", unitsUsed: 0 }); event("task.started", t.id); }
    const results = await Promise.all(ready.map(attempt));
    ready.forEach((t, i) => {
      const result = results[i]; states.set(t.id, result);
      event("task." + result.state, t.id, result.state === "succeeded"
        ? { unitsUsed: result.unitsUsed, outputDigest: result.outputDigest }
        : { unitsUsed: result.unitsUsed });
    });
  }
  const tasks = Object.fromEntries(states);
  const unitsUsed = [...states.values()].reduce((n,s) => n + s.unitsUsed,0);
  const status = [...states.values()].every(s => s.state === "succeeded") ? "succeeded" : "incomplete";
  event("workflow.finished", null, { status, unitsUsed });
  return { status, graph, tasks, unitsUsed, events, journalHead: events.at(-1).hash };
}
