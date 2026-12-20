# Reproduce the benchmark

This folder is self-contained. No network access, provider credentials, paid services, packages, Docker, database, or TypeScript compiler required. Install Node.js from https://nodejs.org/ if needed. Node 24.12+ LTS has stable native type stripping; v24.24.0 LTS was locally verified for all 72 workload runs, analysis, and audit; v25.6.1 produced the original reference and RC verification but is EOL. Other runtimes/platforms not tested.

From the extracted directory:

    node --version
    node src/run.ts results/local-001
    node src/analyze.ts results/local-001
    node src/audit.ts results/local-001

Optional equivalent aliases:

    npm run benchmark -- results/local-001
    npm run analyze -- results/local-001
    npm run verify -- results/local-001

No dependency installation is necessary: package.json has no dependencies. Choose one command set; the runner refuses an existing output folder. After completion, analyze.ts and audit.ts generate derived JSON alongside immutable raw records. Failing or timed-out children are retained in runs.ndjson and logs; incomplete outcomes are not valid measurements.

Expected invariant counts per 12 business operations:

| Condition | baseline attempts / completions / failures | modified attempts / completions / failures |
|---|---|---|
| EFB-001 both capacities | 24 / 24 / 0 | 72 / 72 / 0 |
| EFB-002 | 42 / 36 / 6 | 54 / 48 / 6 |

EFB-002 both revisions return correct receipts and commit once per operation. Deterministic values, failure schedule, rates, pair seed and timing settings in fixtures/config.json. Reference runtime ~69 seconds. Different hosts/runtime versions may give different timings; exact timings are not reproducibility requirements. CPU inconclusive is not equivalence.

To regenerate analysis on the provided evidence:

    node src/analyze.ts results/reference-run
    node src/audit.ts results/reference-run

The included Node 24 LTS reproduction can be analyzed and audited analogously by replacing results/reference-run with results/node24-validation. Derived output regenerated; copy analysis/audit first if comparing versions. Raw workload records are not changed. See evidence.md for redactions and provenance.

To inspect a single fresh workload:

    node src/workload.ts EFB-001-headroom candidate results/example.json
    node src/workload.ts EFB-002 baseline results/example-recovery.json

Parent results directory must exist; output must be new. One workload is not a full repeated comparison.

Do not tune delays, capacity, pricing, thresholds, or seeds after observing results to obtain a desired finding. Record deviations as new experiments. Preserve existing data and negative findings.

When sharing new locally generated records, review them first: the unmodified runner captures absolute command paths, OS/hardware metadata, timestamps, and stdout/stderr; failed stacks can contain private paths. Never upload credentials or personal information.
