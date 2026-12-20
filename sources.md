# Sources and attribution

Benchmark code, synthetic inputs, outputs, protocols and analysis were produced for this research. No third-party source code, datasets, vendor logos or package dependencies bundled. Node.js runtime modules are consumed through separately distributed Node.js under its own terms. References acknowledge related concepts and existing engineering tools; not endorsement or feature-absence claims.

- [Node.js test runner](https://nodejs.org/api/test.html): standard test execution and failure handling.
- [Node.js process API](https://nodejs.org/api/process.html): process CPU and memory.
- [Node.js timers](https://nodejs.org/api/timers.html): timer scheduling not an exact clock; we record actual timing.
- [Node.js TypeScript support](https://nodejs.org/download/release/latest-v24.x/docs/api/typescript.html): native type stripping stable from 24.12; not static checking.
- [Grafana k6 metrics](https://grafana.com/docs/k6/latest/using-k6/metrics/): custom counters and thresholds for explicit resource measurements.
- [Bencher custom benchmarks](https://bencher.dev/docs/how-to/track-custom-benchmarks/): custom measures for benchmark comparison.
- [MarginCI documented cost measurements](https://marginci.com/docs/measurement/): related application-cost comparison; not independently executed.

Documentation, not competitor benchmark results. No outside code copied from these sources. Exact measured runtime and results in manifest and JSON.
- [GitHub issue templates](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/configuring-issue-templates-for-your-repository): public feedback templates; the repository owner has not been specified.
