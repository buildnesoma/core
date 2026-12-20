# Nesoma Core

**The Work Graph for Autonomous Agents**

A dependency-aware local reference engine for structured workflows. It validates caller-defined tasks, matches declared capabilities, runs explicitly supplied adapters, applies acceptance rules and produces a hash-linked execution journal.

## Run

Requires Node.js 20+ and no third-party runtime dependencies.

```sh
npm test
npm run example
npm run run
```

- `example`: validate a four-task market-brief graph.
- `run`: execute deterministic local adapters against a provided dataset.

## Public interfaces

| Export | Responsibility |
| --- | --- |
| `createWorkGraph` | Validate budget bounds, task IDs, dependencies and cycles |
| `readyTasks` | Identify tasks whose prerequisites are complete |
| `routeReadyTasks` | Match ready tasks to declared capabilities |
| `executeWorkGraph` | Schedule local adapters with bounded concurrency and dependency-aware failure propagation |
| `digest` | SHA-256 digest of canonical JSON-compatible data |
| `verifyJournal` | Check hash linkage and event ordering |

The runner passes accepted output from prerequisites to dependent adapters. It records reported abstract unit use, rejects invalid usage and supports a caller-provided acceptance function. The engine does **not** authorize or enforce external expenditure, call models, discover remote agents or move tokens. A hash-linked journal detects accidental modification; without a trusted head or signature, it is not proof that execution occurred.

## Repository layout

```
src/
  index.mjs
  work-graph.mjs
  runner.mjs
examples/
  market-brief.mjs
  run-local.mjs
test/
  work-graph.test.mjs
  runner.test.mjs
```

[SDK](https://github.com/buildnesoma/sdk) · [MCP](https://github.com/buildnesoma/mcp) · [Architecture](https://github.com/buildnesoma/docs) · [X](https://x.com/BuildNesoma)

MIT
