---
paths: ["tests/**", "simtest/**", "legacy/**"]
---
- Never weaken an assertion, delete a test or drop a case to get green; fix the cause.
- `legacy/` is not loaded by the app and must not be edited or deleted without approval.
- simtest only reads the app; its reviews are simulated feedback.
