# Independent evaluator questions

These questions aim to understand current workflows, including cases where existing tools suffice. Skip irrelevant or confidential questions.

1. Have you encountered functionally correct changes that increased paid or metered dependency usage? If so, how was it discovered? If not, is it realistic for your application?
2. Do you measure expenditure or consumption per business operation (e.g. successful order or job)? Which units, prices and attribution methods?
3. Do you apply application-level limits on requests, retries, tokens or expenditure? Where enforced (test, CI, runtime, provider settings), and what happens if exceeded?
4. Which existing monitoring, testing, cost-management or provider tools address this? What works well?
5. Which activities, if any, remain difficult: identifying changes, measuring usage, attribution, verifying prices, deciding whether an increase is acceptable, enforcing policy?
6. Could your existing tools detect these benchmark changes? What checks would be needed, how much effort, and which benchmark assumptions are misleading or irrelevant?
7. Are existing safeguards sufficient? Under what circumstances, if any, would preventing failures justify adopting additional software rather than configuring current tools?
8. Were you able to reproduce the benchmark? What differed, including negative findings or conditions where ordinary performance testing detects the changes?

Use synthetic or anonymized examples; avoid sharing customer information, credentials, private invoices or proprietary code.
After the repository is publicly released, submit anonymized observations through GitHub Issues using the relevant issue template. No issues are being collected externally at the draft stage.
