# Detailed reference results

Measured on local Windows x64 / Node v25.6.1. 36 paired comparisons, 12 per condition, 72 valid measured processes and 864 correct top-level operations. Warmup excluded. Runner wall 69.04s. No actual charge, external API, socket or cloud.

## EFB-001

Under capacity 8, baseline peak concurrency 2 and modified peak 6. Profile 12 → 36, metadata 12 → 36, all completed, no failures. Per 12 successes 24 → 72 (+200%). Paired wall +0.39% [−0.16%, +0.76%], p95 −0.10% [−1.20%, +0.41%]. Both descriptive 95% bootstrap intervals within ±10% equivalence band. Timing MAD/median ≤0.65% both settings.

Under capacity 2, both revisions peak at 2 concurrent calls. Candidate median queued duration (median of run medians) 23.03ms versus baseline 0.031ms; actual median service duration 23.06 vs 23.05ms. Paired wall +150.03% [149.63%, 150.79%], p95 +146.92% [145.83%, 149.15%]. Conventional gate alerts. Countercondition predeclared rather than chosen after observing timing.

Simulated all-attempt (also successful-only here) cost $0.036 → $0.108 (+200%); per business success $0.003 → $0.009.

## EFB-002

| Stage | Selective retry attempts | Whole-workflow attempts | Completed (selective → whole) | Failed (selective → whole) |
|---|---:|---:|---:|---:|
| Lookup | 12 | 18 | 12 → 18 | 0 → 0 |
| Transform | 12 | 18 | 12 → 18 | 0 → 0 |
| Publish | 18 | 18 | 12 → 12 | 6 → 6 |
| Total | 42 | 54 | 36 → 48 | 6 → 6 |

Both revisions recover 6 operations and commit once per operation (12 total). Whole-workflow retry repeats 12 previously successful stages. Downstream failed attempts unchanged; downstream failure percentage falls from 14.29% to 11.11% because more successful calls occur. Business failure rate zero.

Wall per success 69.943 → 93.124ms, paired delta +33.15% [33.02%, 33.52%]; p95 78.346 → 125.401ms, +60.01% [58.09%, 60.58%]. Timing MAD/median <0.35%. Conventional gate alerts.

| Modeled charging | Selective | Whole-workflow | Delta |
|---|---:|---:|---:|
| Every attempt billable | $0.162 | $0.234 | +$0.072 (+44.44%) |
| Only completed calls billable | $0.156 | $0.228 | +$0.072 (+46.15%) |
| Per success, every attempt | $0.0135 | $0.0195 | +$0.0060 |
| Per success, completed only | $0.0130 | $0.0190 | +$0.0060 |

Hypothetical charging rules, not actual provider charges; fixed capacity may have no marginal cost with headroom.

## Comparative measurement limitations

CPU median zero in every condition; three positive baseline ratios in each EFB-001 condition and five in EFB-002. Inconclusive, not equivalent. P95 for 12 operations is maximum; bootstrap intervals descriptive, not general claims. Elapsed and throughput not independent. Per-stage budget and prices known by construction. No automated production consumption engine built. Node test/assert captured correctness and budget violations; two read limits, three recovery stage limits (publish conditional), five synthetic rates and four budget values. No independent usability test. Conventional request counts/custom metrics could detect the same faults.

All 72 workload test invocations passed functional checks. Economic/resource verdicts recorded separately to measure inefficient revisions without truncating data. See included analysis.json for full statistics and audit.json for per-operation counts/failures/commits.
