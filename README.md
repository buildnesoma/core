# Nesoma Core

**The work graph for autonomous agents.**

Nesoma explores how a single objective becomes a coordinated network of dependent tasks, specialist capabilities, budget allocations, and verifiable outcomes.

This repository contains a dependency-free local reference engine. It validates a declared directed acyclic graph (DAG), checks budget allocations, identifies ready tasks, and matches tasks against declared agent capabilities.

## Run locally

Requires Node.js 20 or later.

```sh
npm test
npm run example
```

The market-brief example uses 100 illustrative units across four dependent tasks. Units are abstract; they are not token balances or prices.

## Source

| Path | Purpose |
| --- | --- |
| `src/work-graph.mjs` | Graph validation, dependency ordering, ready-task selection and capability matching |
| `examples/market-brief.mjs` | A reproducible local workflow |
| `test/work-graph.test.mjs` | Tests for valid workflows, dependency failures and budget constraints |

## Development scope

This engine processes task definitions supplied by the caller. Model-driven planning, agent execution, proof evaluation, persistence, SDK endpoints, and on-chain settlement are planned, not implemented here. No network or wallet connection is needed.

See [architecture notes](https://github.com/buildnesoma/docs) and [settlement design](https://github.com/buildnesoma/contracts).

[Follow Nesoma on X](https://x.com/BuildNesoma) · MIT
