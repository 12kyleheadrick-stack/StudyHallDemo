# StudyMeadow launch checklist

**Target January 10, 2027** · Baseline December 22, 2026 · main `2418d52`

**Free — HOLD** pending core evidence and Kyle's decision. **Premium — HOLD** pending core and Premium evidence and separate approval. These are readiness assessments. No production change is authorized.

**Next up** — P1 is in progress on a local branch. Development takes P5, then P4, in separate branches. Kyle can check P2 in parallel. QA can prepare C1 and C2 with synthetic data. If Stripe is delayed, continue core testing.

## How to use this list

Development owns delivery and updates this file through PRs. QA independently verifies behavior. Security reviews accounts, sync and payments. Reviewers start fresh and get the diff and the criteria, never the author's conclusions. Codex adds a second review of accounts, sync and payments when it has usage. If it has none, record that the review was not done. A missing review never counts as a pass. Kyle owns business decisions and rollout. Dates below are proposed checkpoints.

- Keep a box open until its whole condition is demonstrated. Add evidence below using the ID. Record partial progress, failures and blocked checks with an owner and retest date. Reopen affected checks after changes.
- Use synthetic materials, fake AI responses and sandbox payments. Keep application AI, live sales and rollout flags off. Additional spend is $0. No renewals, limit increases or new services. If a dependency requires approval, record the estimate and free fallback and continue independent work.
- Preserve existing approval gates for saved data, risky changes and visual releases. Keep secrets, student records and private dashboard images out of this file.

## Premium first · December 22–28

- [ ] **P1 · Development + QA — Expiration and offline access** (plan Task 2). Compare the offline branch with current main and preserve the account fixes from [#286](https://github.com/12kyleheadrick-stack/StudyHallDemo/pull/286). Test trial and cancelled access ending on time and renewing members offline through the seven-day boundary. Expire during an edit, quiz and timer. Save earned time once, stop the timer, keep saved work readable and prevent later writes across reloads and tabs. Restore editing on verification. Free plans stay editable.
- [ ] **P2 · Kyle — Payment prerequisites.** Confirm Stripe verification, Managed Payments eligibility and a working support inbox. Record status only. If unavailable, hold trials and sales.
- [ ] **P3 · Development + QA — Student journey** (plan Tasks 3 and 5, then the Stripe sandbox). From a fresh account, demonstrate the seven-day, three-plan trial without a card, remaining allowance, expiry reminder, view-only explanation, purchase return, cancellation, restoration and card change. Verify the subscription uses the new card. Give Kyle phone and tablet screenshots before rollout.
- [ ] **P4 · Development + Security — Capacity.** Reconcile the local reservation work with main. Simulate simultaneous purchases, trials, retries, abandoned checkouts, renewals and a dispute won after cancellation. Show existing paid allowances stay available, counters reset at the correct boundary and modeled limits hold. Reconcile successful reads, discarded drafts and completed plans with the advertised 20 plans. Escalate any mismatch before selling.
- [ ] **P5 · Development + Security — Billing exceptions.** Verify all six pre-sale items in [Premium launch notes](PREMIUM_LAUNCH.md). Track every affected account, clear resolved alerts, clean up missing sessions, reject stale checkout links, block renewal during any dispute and honor the full seven-day grace period. Test duplicate and out-of-order notices, declined renewals, recovery and refunds in sandbox.
- [ ] **P6 · Development + Security — Account deletion** (plan Task 4). Confirm renewal stops before deletion. Simulate failure at each step and retry. Verify no continuing charge, cross-account access or unrelated file loss. Match retention disclosures to actual behavior. This change goes live for every account, so Kyle's yes is needed before merge.
- [ ] **P7 · Kyle + QA — Offer and policies.** Compare the trial, $4.99 monthly offer, limits, cancellation, refunds, data use and support links across the app, checkout and public terms. Verify access to billing management when reading is disabled.
- [ ] **P8 · QA + Kyle — Premium reading quality.** Repeat C2 for the actual Premium reader only after separate authorization. Fake responses verify the workflow only. Record unresolved quality gaps and hold Premium if real extraction remains unverified.

## Core gates for both releases · December 29–January 4

- [ ] **C1 · Development + Security — Saved work.** Create distinct guest and account plans with attachments. Exercise backup/restore, two tabs, offline edits, reconnect, sign-out, account switching and delayed responses. Compare plans, files and progress before and after. No silent loss, overwrite or account crossover.
- [ ] **C2 · QA — Study quality.** Label expected topics, exclusions, goals and deadlines before testing notes, mixed files, scans, public links and exam reviews. Record missing, duplicate and invented topics by fixture. Check goal changes, ordering, study days, available hours and conflicting deadlines. Unsupported or infeasible inputs need clear warnings. Resolve material errors or narrow the supported scope with Kyle.
- [ ] **C3 · Mobile team + QA — Device journey.** At 390px, tablet and desktop widths, create a plan, study, pause, resume and restore progress. Repeat offline and after updating the installed app on a phone. Check keyboard access, focus, readable controls and accessibility results.
- [ ] **C4 · Development — Hosting and rollback.** Verify the intended domain, guest storage continuity, cached app updates, deployed settings, usage alerts and remaining hosting allowance. Rehearse rollback with synthetic plans. If migration cannot preserve work, defer migration and verify the existing host. GitHub Pages does not allow selling, so Premium cannot launch until the move is done ([payments design](docs/superpowers/specs/2026-12-19-premium-payments-design.md), sections 5 and 10).
- [ ] **C5 · Security + Kyle — Privacy.** Verify consent, existing age restrictions, deletion, course material handling and public privacy and support links. Confirm a free-only build offers no hidden paid entry points or live AI calls.
- [ ] **C6 · Independent QA — Release candidate.** Record exact commit, scope, CI and independent results. Run `node tests/run-all.js index.html` with Playwright, Chromium and axe-core. Preserve regression floors. For team changes also run `node team/ledger.mjs validate` and `node tests/team.test.mjs`. Retest fixes and verify the hosted build matches the reviewed candidate.

## Launch decisions · January 5–10

- [ ] **D1 · Kyle + QA · January 5–7.** If Kyle approves invitations, observe testers using synthetic materials. Record blockers and retest fixes. Otherwise record that testing was deferred. Simulated feedback is separate.
- [ ] **D2 · Kyle · January 8.** Record Free GO or HOLD for the exact build after C1–C6. Any unresolved data loss or account exposure holds both releases.
- [ ] **D3 · Kyle · January 8.** Record Premium GO or HOLD separately after C1–C6 and P1–P8, including the hosting move in C4. A free-only launch keeps paid features off. Record separate approvals for any activation or spend.
- [ ] **D4 · Development + QA · January 10.** Release only cleared scope through the approved PR path. Smoke-test guest creation, reload, sign-in, saved work and flag state. If a critical check fails, stop rollout and follow the verified rollback plan. Record hosted version and result.

## Evidence and handoff

| ID | Date / version | Evidence and result | Owner / next check |
| --- | --- | --- | --- |
| C1 | Dec 22 / 2418d52 | [Account isolation merged](https://github.com/12kyleheadrick-stack/StudyHallDemo/pull/286) after an independent review (T-20261222-qs6x, QA pass). Retest together with the offline Premium work is open. | Development / Dec 25 |
| P1 | Dec 22 / d4a2ba1, local | Offline work 4d97a0e merged onto main 2418d52 on the unpushed branch `claude/premium-pause`, keeping the #286 fixes. The pause check (`planPaused`) does not exist yet on main or that branch. The developer's new browser test, not yet committed, reports that 44 plan-changing actions still change an ended plan. The guards are in progress. No full-suite result and no independent review yet. **In progress.** | Development / Dec 25 |
| P3, P4 | Dec 22 / 2418d52 | [Hidden billing merged](https://github.com/12kyleheadrick-stack/StudyHallDemo/pull/285). Dispute capacity risk documented. Compare reservation branch 7e432b1, whose task T-20261222-sp7i and local-only approval A-20261222-n3cd are on that branch, not main. Also check a dispute or refund that lands during a renewal while reads are reserved. | Development / Dec 25 |

For new rows include the check ID, reviewed SHA, test or PR link, reviewer, result, remaining risk and next retest date. At each Friday review carry forward unresolved items. Record Kyle's decisions with date and scope.

[Student screen plan](docs/superpowers/plans/2026-12-21-premium-student-screens.md) · [Stripe sandbox](STRIPE_SETUP.md) · [QA checklist](team/QA_CHECKLIST.md)
