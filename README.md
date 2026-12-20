# Economic Failure Benchmark

**v0.1.0 | local, dependency-free research benchmark**

Can an application use more metered resources while still producing correct outputs at similar latency? These two synthetic benchmark cases show a conditional example, a counterexample, and a recovery-related resource increase.

## At a glance

In the original reference run, all 72 measured workload executions passed correctness checks (864 successful business operations). Counts below are exact per 12 successful operations; latency figures are medians across 12 runs per revision.

| Condition | Metered dependency attempts: baseline → modified | Wall time per successful operation | Modeled cost* |
|---|---:|---:|---:|
| EFB-001: concurrent redundant calls, spare capacity | 24 → 72 (+200%) | 31.014 → 31.111 ms | $0.036 → $0.108 |
| EFB-001: same calls, constrained capacity | 24 → 72 (+200%) | 31.048 → 77.721 ms | $0.036 → $0.108 |
| EFB-002: whole-workflow retry vs stage-only | 42 → 54 (+28.57%) | 69.943 → 93.124 ms | $0.162 → $0.234 |

*Modeled all-attempt charges per 12 successes using synthetic prices, not actual fees. Actual financial expenditure: $0.*

- **Spare capacity:** EFB-001 tripled metered attempts while paired median wall time changed +0.39%. Wall and p95 met the predeclared ±10% equivalence band. CPU is inconclusive, not equivalent.
- **Constrained-capacity counterexperiment:** the same redundant calls increased paired median wall time by 150.03% and p95 by 146.92%. Conventional timing detected this regression.
- **Recovery:** EFB-002 repeated 12 already-completed metered stages while both revisions produced 12 correct receipts and six recovered operations. Whole-workflow retry also increased latency; conventional timing detected it.
- **Explicit resource assertions detected every tested regression.** This benchmark does not establish that existing tools are inadequate, that any new tool is superior, or that resource increases necessarily cause higher real expenditure.

## Reproduce locally

Install Node.js 24.12+ LTS from https://nodejs.org/ if needed. The reference run used Node 25.6.1 (EOL; not recommended for production). Release validation uses the installed Node 24.24.0 LTS and the existing Node 25.6.1 reference/RC verification. See [runtime validation](runtime-validation.md) for the recorded results. Native TypeScript type stripping runs the code without a compiler; it does not statically type-check it. No npm dependencies, Docker, network or credentials needed.

From this directory:

    node --version
    node src/run.ts results/my-run
    node src/analyze.ts results/my-run
    node src/audit.ts results/my-run

Optional npm aliases (npm not required):

    npm run benchmark -- results/my-run
    npm run analyze -- results/my-run
    npm run verify -- results/my-run

Use one set of commands and a fresh run directory. Both benchmark cases and the constrained sensitivity run automatically. The reference runner took about 69 seconds. See [reproduction.md](reproduction.md) and [protocol.md](protocol.md). No network calls or paid services.

## Benchmark design

| Case | Baseline | Modified | Held constant |
|---|---|---|---|
| EFB-001 | Two necessary concurrent reads | Six calls: necessary reads plus four duplicates | Identical results, fixed synthetic service delays, FIFO capacity and workload |
| EFB-002 | Retry failed publish stage only | Retry whole workflow after publish fails | Identical receipts, deterministic failure schedule, idempotent commit |

EFB-001 runs available capacity (8 concurrent calls) and constrained capacity (2), fixed within each pair. EFB-002 fails the first publish attempt on six of twelve operations, before committing. The lookup and transform stages are deterministic and safe to preserve in the fixture; selective retry is not necessarily safe for arbitrary workflows.

Methods: 12 independent pairs per condition, fresh processes, balanced seeded order, 3 warmup and 12 measured operations per run. Shared functional assertions, actual dependency ledger, wall/p95 and process CPU metrics, predeclared explicit resource budgets, and synthetic monetary assertions. No external service or actual provider workload.

## Detection comparison

| Condition | Functional tests | Conventional timing/error checks | Explicit resource assertions | Synthetic economic assertions |
|---|---|---|---|---|
| Spare capacity | Pass | No timing/error alert; CPU inconclusive | Alert | Alert |
| Constrained capacity | Pass | Alert | Alert | Alert |
| Whole-workflow retry | Pass | Alert | Alert | Alert |

Both revisions completed the functional workload successfully. All 12 baseline resource and economic checks passed and all 12 modified checks triggered in each condition. An alert means a fixture-specific budget was exceeded, not that an arbitrary production change is necessarily undesirable.

Headroom paired median wall delta +0.39% (descriptive 95% paired bootstrap interval −0.16% to +0.76%); p95 −0.10% (−1.20% to +0.41%). Both intervals within ±10% equivalence. CPU could not be established. Constrained setting increased paired wall +150.03% and p95 +146.92%; EFB-002 +33.15% wall and +60.01% p95. Treat these as conditional synthetic-workload evidence, not a universal masking claim. Existing observability and standard explicit assertions can expose these behaviors.

## Synthetic pricing

| Operation | Illustrative charge per attempt |
|---|---:|
| Profile | $0.001 |
| Metadata | $0.002 |
| Lookup | $0.002 |
| Transform | $0.010 |
| Publish | $0.001 |

EFB-002 every-attempt pricing increases $0.162 → $0.234 (+44.44%); success-only pricing increases $0.156 → $0.228 (+46.15%). Both have $0.072 absolute delta, six failed publishes in each revision. Fixed-capacity billing may yield zero marginal expense. No actual prices, receipts, token costs, discounts or production workloads used.

## Evidence, limitations and reproducibility

- [Detailed results](results.md), [protocol](protocol.md), [limitations](limitations.md), [sources](sources.md).
- [Reference analysis](results/reference-run/analysis.json), [manifest](results/reference-run/manifest.json), [run index](results/reference-run/runs.ndjson), [audit](results/reference-run/audit.json).
- All 216 original measured JSON/stdout/stderr files are included byte-for-byte. Private command paths and protocol wording redacted; start/end timestamps reduced to date. No changes to source implementations, fixture settings, measurements, or findings. [Evidence provenance](evidence.md).
- Verify reference counts with node src/audit.ts results/reference-run (writes derived audit only). Exact counts should reproduce; wall/CPU timing can vary. Current positive result does not establish production defect frequency, commercial demand, or adequacy of arbitrary monitoring tools.

## Feedback and contributions

GitHub Issues is the feedback channel when the repository is public. Open the Issues tab and select an independent reproduction, economic failure report, existing tools and safeguards, or methodology concern template. [Evaluation questions](feedback.md) and [contribution guidance](CONTRIBUTING.md). Share counterexamples, inconclusive results and successes; use synthetic or authorized anonymized data.

## License

Licensed under the [MIT License](LICENSE). Copyright (c) 2026 cicidacroc. The package is marked private to avoid accidental npm publication.
