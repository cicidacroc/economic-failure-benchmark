# Runtime validation

The same benchmark and fixtures were tested without dependency installation on a single local Windows x64 host using:

| Runtime | Test | Workload executions | Audit |
|---|---|---:|---|
| Node v25.6.1 | Original reference run | 72/72 | 0 errors |
| Node v25.6.1 | Standalone RC archive validation | 72/72 | 0 errors |
| Node v24.24.0 LTS | Proposed v0.1.0 release validation | 72/72 | 0 errors |

Node 24.24.0 was available locally; no system installation or runtime modification. Node 25.6.1 is EOL and not recommended for production. Node 24.12+ native type stripping is stable per official Node documentation; only 24.24.0 and 25.6.1 were actually exercised. Other platforms and Node releases remain unverified. This is repeatability on the same host, not external independent validation.

## Node 24 LTS observed reproduction

72 valid measured runs, 864 successful business operations. No new cases, timing changes, fixture changes, or threshold changes. Runner 69 seconds (approx). All expected attempt, completion, failure, and budget comparisons matched.

| Condition | Attempts, baseline → modified | Wall per success (ms) | Paired median wall change | Conventional timing gate |
|---|---:|---:|---:|---|
| EFB-001 spare capacity | 24 → 72 | 30.923 → 30.932 | −0.01% | No alert, wall/p95 equivalent within ±10% |
| EFB-001 constrained capacity | 24 → 72 | 30.891 → 77.143 | +149.92% | Alert |
| EFB-002 recovery | 42 → 54 | 69.413 → 92.458 | +33.49% | Alert |

P95 paired medians −0.72%, +147.75%, +60.42%, respectively. CPU inconclusive for all. All baseline budgets passed and all modified explicit resource/economic assertions alerted, reproducing the original qualitative conclusions. Actual costs $0; modeled rates unchanged.

Public [Node 24 analysis](results/node24-validation/analysis.json), [manifest](results/node24-validation/manifest.json), [audit](results/node24-validation/audit.json) and [run index](results/node24-validation/runs.ndjson). Raw workload JSON/stdout/stderr (216 files) and source/config/protocol snapshot are byte-identical to the validation run. Invocation paths normalized and precise start/end times removed; no quantitative measurement changed.

To verify using either tested runtime:

    node src/analyze.ts results/node24-validation
    node src/audit.ts results/node24-validation

This regenerates derived analysis/audit only. Original reference-run remains unchanged.
