# Student accounts and cross-device sync: plan (PROPOSED, not approved, nothing built)

Status: **Phase 2 (account UI behind the `accounts` flag, off by default) built 2026-12-13 after Kyle said Go.** Earlier: Kyle approved Phase 1 only (2026-12-13). Phase 1 (`sync.js`, inert, flag `accounts` off, no service) is built; later phases still need his go-ahead. The plan itself was written 2026-12-13.

Phase 1 differences from the text below: conflicts use the locally stored last-synced copy (`base`) so deletions need no tombstones; if that copy is lost, the merge becomes a union and a deleted item can come back (nothing is lost). `app.js` does not call the engine yet, and `tests/sync.test.js` asserts that; remove that assertion in Phase 2.
Goal: a student logs in on their own computer, phone, or someone else's device and their plans and progress follow them, free if possible, otherwise cheapest.

## 1. Recommendation

**Firebase Authentication + Cloud Firestore on the free Spark plan, called with plain `fetch` (REST), no SDK, no build step.**

Why, in plain words:
- Cost is **$0 at 100, 1,000 and about 10,000 registered students**, with no credit card (Spark says "No payment method needed"). A free plan cannot run up a bill; at worst syncing pauses for the day (see section 6).
- Google stores and checks the passwords and sends the verification and reset emails. We never handle a password, which matters most because many students are minors. The hand-rolled alternative would make us responsible for password hashing, reset tokens and email deliverability.
- It does not pause by itself (Supabase free projects pause after a week of no activity).
- It fits the current app: no build step, one extra `fetch` host list in the CSP, existing feature flags for rollout, and the app stays fully usable without an account (guest mode).

Main downsides, stated honestly: lock-in to Google (mitigated: the app keeps a complete local copy and has a data export, and the sync layer is one small module); Firestore documents max 1 MiB; reset emails are capped at 150 a day on Spark; and legal questions about minors that need a professional (section 8).

Second choice: Supabase (nicer database, but the one-week auto-pause and the 2-emails-an-hour built-in sender both need workarounds). Third: Cloudflare Workers + D1 with our own auth (cheapest to scale, but the most security work and a paid email path).

## 2. Options compared

All figures come from the vendors' own pages read on 2026-12-12/13. Re-verify before building (list in section 11).

| | Firebase Auth + Firestore (Spark) | Supabase (Free) | Cloudflare Worker + D1 + own auth |
|---|---|---|---|
| Free users | 50,000 monthly active users (Auth) | 50,000 MAU | no user cap; limited by requests/rows |
| Free data limits | Firestore: 1 GiB stored, 20K writes/day, 50K reads/day, 10 GiB/month egress | 500 MB database, 5 GB egress | D1: 5 GB total (500 MB per database), 5M rows read/day, 100K rows written/day; Workers 100K requests/day |
| When limit is exceeded | Not stated on the pages read; Firestore historically refuses requests until the daily reset (**verify**) | Over 50K MAU: email notice and a grace period (Fair Use Policy), not an automatic bill | From 2026-09-01 D1 returns errors until midnight UTC; stored data is safe |
| Paid step | Blaze pay-as-you-go (needs a card). Auth beyond 50K MAU: $0.0055 per MAU (50K to 100K) | Pro from $25/month, includes 100K MAU, then $0.00325 per MAU | Workers Paid minimum $5/month, then usage |
| Password handling | Google (we never see passwords) | Supabase Auth | We write it (hash, reset tokens, rate limits). Free Workers allow 10 ms CPU per request; whether a safe password hash fits is **unverified** |
| Verification and reset email | Sent by Google. Spark limits: verification 1,000/day, password reset 150/day, email-link sign-in only 5/day | Built-in sender is 2 emails/hour and unusable for real users; custom SMTP needed (30/hour via dashboard); SMTP is free to enable but needs an email provider | Cloudflare Email on Workers Free sends only to verified addresses, so a real reset flow needs Workers Paid (3,000 emails/month included, then $0.35 per 1,000) or a provider such as Resend (free: 3,000/month and 100/day) |
| Social / passwordless | Google sign-in etc. supported (needs extra CSP/script, later phase); email-link is capped at 5/day on Spark so skip it | Social and anonymous sign-in included free | We would build it |
| Inactivity pause | None found | **Free projects pause after 1 week of inactivity** | None |
| Works from static GitHub Pages + CSP | Yes via REST: add three `googleapis.com` hosts to `connect-src` | Yes: one project URL in `connect-src` | Yes: we already have a Worker and CSP entry |
| Lock-in | Google; data is JSON we can export | Low (Postgres, open source) | Lowest, but we own everything |
| Build effort | Medium | Medium | Highest (auth is the risky part) |

Not evaluated in depth: Clerk, Auth0, Appwrite, self-hosted options. They were not researched against official pages, so no claims are made about them.

## 3. Cost at 100, 1,000 and 10,000 registered students (Firebase)

Assumptions (ours, to be measured in the pilot): 30% of registered students open the app on a given day; each active student causes about 4 sync writes and 3 reads a day (writes are debounced, see section 5); a saved study state is about 100 KB (measure; the app also keeps uploaded files outside the synced data).

| Registered | Daily active | Writes/day (limit 20K) | Reads/day (limit 50K) | Stored (limit 1 GiB) | Auth MAU (limit 50K) | Monthly cost |
|---|---|---|---|---|---|---|
| 100 | 30 | ~120 | ~90 | ~10 MB | 100 | $0 |
| 1,000 | 300 | ~1,200 | ~900 | ~100 MB | 1,000 | $0 |
| 10,000 | 3,000 | ~12,000 | ~9,000 | ~1 GB (at the limit) | 10,000 | $0 if storage is compressed, otherwise it hits the storage cap first |

Notes: an exam-week spike (60% active at 10,000 students) would exceed the write limit, so rate-limited syncing and compression are part of the design. **Paid overage prices for Firestore were not verified**; they will be looked up from official docs and shown to Kyle before any card is added.

**What would cost money:** only moving to the Blaze plan, which this plan never does without Kyle's explicit yes with the numbers in front of him. Possible later paid items, all optional: a custom email sender domain, bigger quotas, a school/district data agreement. None is needed for launch.

## 4. Data model

Firestore, one document per student:

`users/{uid}` fields:
- `schema`: integer (starts at 1)
- `rev`: integer, increases on every accepted write
- `device`: random id of the device that wrote last
- `updatedAt`: ISO time
- `blob`: string, the study state serialized as JSON, then gzip and base64 when larger than ~200 KB (browser `CompressionStream`, no library)
- `prev`: string, the previous blob (one-step undo and recovery)

Rules (Firestore security rules): a signed-in user can read and write only `users/{their own uid}`; no listing; document size and field names are checked. Email is not stored by us at all (Google Auth holds it).

If a blob ever approaches the 1 MiB document limit, split into `users/{uid}/parts/{n}`. Uploaded study files (materials in IndexedDB) are **not** synced in phase 1: only their names and sizes are, and the other device shows "file is on your other device". Syncing files would need extra storage that may cost money and is a separate proposal.

What is synced: `subjects`, `quickTasks`, `assignments`, `activity`, `settings`, `logged`. What is never synced: `stopwatch` running state, caches (`studyHallDemo_vc` video cache), flags, the per-browser rollout bucket, anything in `legacy/` such as `studyPlannerV2`.

## 5. Sync design and conflict resolution

- **Local first.** The app keeps working from `localStorage` exactly as today. Sync is a background copy, so offline use, slow networks and quota errors never block studying.
- **Push:** after `save()`, a debounced push (at most one write per 60 s while changing, plus once when the tab is hidden or closed). Push is a Firestore `commit` with the precondition "revision is still what I last saw".
- **Pull:** on app open, on tab focus (at most every 5 minutes), and after sign-in.
- **Conflict (precondition fails or both sides changed):** three-way merge using the last synced copy stored locally (`base`):
  - Subjects are matched by `id`. Changed on one side only: take that side. Changed on both: the subject with the later change time wins, except additive lists that are merged by id: flashcards (`cards`), `quickTasks`, `assignments`, schedule blocks marked `done`.
  - `activity[date].sec` and block `actualSec` (actual studied time): take the larger value per date or block, never add (adding double counts when both devices saw the same minutes), and never lose logged time.
  - Deletions use small tombstones (id plus time) kept 30 days, so a deleted subject does not come back.
  - Deleted vocabulary stays deleted through the existing `vocabGone` list, merged as a union.
  - To compare "later", a sidecar map `syncMeta` (id to last-changed time) is kept next to the state; existing shapes are not changed, per CLAUDE.md.
- Every merge result is saved locally first, then pushed. The pre-merge local copy is kept as `studyHallDemo_v1_premerge_backup` and the server keeps `prev`.
- Clock skew: change times use the server `updateTime` where possible, not the device clock alone.

## 6. Failure behavior and quotas

- Free quota exhausted, network down, or token expired: sync pauses, a small banner says "Saved on this device. Syncing is paused," and the app keeps working. The push queue retries with backoff and tomorrow's quota reset fixes it. No bill is possible on Spark.
- Google limits account creation of 100 accounts per hour per IP address (seen in the limits summary; **verify**), which matters for a whole class signing up on one school network. Mitigation: tell teachers to stagger sign-up, or add accounts over a day.
- Password reset emails: 150/day on Spark. At 10,000 students that is enough unless a class resets at once.

## 7. Shared computers, "any device that isn't mine"

- Sign-in screen has "This is a shared computer" (default on when the device has no existing StudyMeadow data). In that mode the refresh token and a copy of the data live only in `sessionStorage`, nothing is written to `localStorage` or IndexedDB, and Sign out wipes everything the session created.
- The guest data of whoever normally uses that computer is never touched or merged without an explicit button press.
- Own-device sign-in keeps the data in an account-specific local key (`studyHallDemo_acct_<uid>`); the existing `studyHallDemo_v1` guest key stays as it is until the student chooses "Add my existing plan to my account".
- Idle sign-out on shared mode after 30 minutes.

## 8. Privacy, security, minors (needs legal review, this is not legal advice)

What the research found and what it did not:
- The FTC says COPPA "was designed to protect children under age 13," and requires verifiable parental consent, with limited exceptions, before collecting personal information online from children. It also requires keeping children's data only as long as necessary. The 2025 amendments exist (rule amended April 22, 2025 per the FTC page banner); their compliance date and any school-authorization rules were **not confirmed** from the pages read.
- Whether FERPA reaches an app a student uses on their own with no school contract was **not resolved** from the pages read. If a school or district adopts StudyMeadow, they will likely ask for a data agreement.
- State student-privacy laws were not researched.

Needs Kyle plus a qualified reviewer to decide before any real student can sign up:
1. Minimum age policy: simplest is accounts for 13 and over with a clear age confirmation, and guest mode for everyone else. A self-declared age gate may not be enough by itself; ask counsel.
2. Who is the operator in the privacy policy (Kyle personally or an organization) and the contact address.
3. Privacy policy and terms page, plus whether Google acting as the data processor is acceptable (Google's Firebase data processing terms need a read).
4. Retention and deletion: the plan includes "Delete my account and data" (deletes the Firestore document and the Auth user via the REST API) and deletes after 24 months of inactivity.

Security measures built into the design: no passwords handled by us; email verification before sync is turned on; strict rules per user; Firebase web config values are public identifiers (not secrets) and are committed, but the API key is restricted to the site's origin and to the three APIs in the Google Cloud console; no analytics or tracking; study text is rendered through the existing escaping; CSP gains only `connect-src` for `https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com` (and `tests/proxy.test.mjs` is updated to cover them). Later optional: App Check against scripted abuse, Google sign-in (needs extra script and frame CSP entries, which is why it is its own phase).

Never in chat: Kyle is never asked to paste keys or passwords. Kyle creates the Firebase project in his own Google console and the public web config is read from the console screen by the build step or typed by Kyle into a repo file.

## 9. Migration of existing data (no loss)

- Everything existing today lives in `studyHallDemo_v1`. Phase 1 adds no change to it. Corrupt data handling (`studyHallDemo_v1_corrupt_backup`) stays.
- `studyPlannerV2` belongs to `legacy/` and is **never read, written or imported**. The current e2e test already asserts that it is untouched; it stays. If Kyle ever wants old V2 data imported, that is a separate proposal.
- First sign-in decision table (nothing is overwritten silently):
  - Cloud empty, device has data: upload the device copy (after saving `premerge_backup`).
  - Cloud has data, device empty: download.
  - Both have data: ask "Combine both (recommended) / Use the cloud copy / Use this device," with a one-line summary of each (number of subjects, last change). Combine uses the section 5 merge.
- Existing data migrations (`normalizeState`, `migrateTopics`) run on downloaded data too, so older cloud copies upgrade the same way.
- A manual "Download my data" button (existing export) is available before the first merge.

## 10. Testing, rollback, simtest

Tests (added to `tests/e2e.js` or a new file counted in `tests/run-all.js`; raise `tests/baseline.json`):
- A mock backend (browser request interception, as the video tests do) so tests never touch Google. A temporary copy of `index.html` with extended CSP, as the video tests already use.
- Migration: existing localStorage state with `studyPlannerV2` present is byte-identical after signing in and out; premerge backup exists.
- Two browser contexts as two devices: edits on both while offline converge, no logged time is lost, deletions stay deleted.
- Quota or 429/403 from sync: banner appears, app keeps working, retry later succeeds.
- Token expiry and sign-out; shared-computer mode leaves no study data in `localStorage` after sign-out.
- Flag off: no network calls to any new host and no sign-in UI.
- CSP test: the hosts in `connect-src` and the sync module's hosts agree.
- Phone width (390px) and fake-clock coverage for the new screens.

Simulated-user tests (`simtest/`): the personas start in fresh browsers, so with the flag off nothing changes. When the flag turns on, simtest must (a) use the guest path and never create real accounts, because accounts would send emails and use quota and would look like real student records, (b) gain probes that the first-run experience is not blocked or crowded by a sign-in prompt, and that the sign-in and sync-banner text is understandable at phone width. The two `simtest-*` workflows and `SIMULATED_USER_TESTING.md` are updated in phase 2, and results stay on the `simtest-data` branch.

Rollback at any phase:
1. Set the flag default to off (one-line PR) or use `?flag=accounts:off`; the app returns to today's local-only behavior. Local data was never moved, so nothing is lost.
2. Cloud data stays in Firebase untouched, ready for a later retry, or is deleted by Kyle in the console.
3. Revert the PR. The Firebase project can be disabled in the console with no effect on the live site.
Rolling back is free and instant, which matches the standing rule for deploys.

## 11. Phases (feature flag name: `accounts`, default off)

- **Phase 0, needs Kyle:** approve this plan; create the Firebase project in his Google account (we send exact click-by-click steps, he does not paste secrets); decide the age policy, operator name and contact address; privacy policy and terms reviewed.
- **Phase 1, no real service:** sync engine, merge logic, local account keys and shared-computer mode, all behind the flag with a mock backend. Fully tested. Nothing students can see.
- **Phase 2:** sign-up, sign-in, email verification, reset, sign-out, delete account UI. Flag stays off for the public; Kyle and a few testers turn it on with `?flag=accounts:on`. Simtest changes land.
- **Phase 3:** turn on sync for those testers; watch quota use for 1 to 2 weeks; then percent rollout 5, 25, 100 using the existing percent flag. Banner and quota guard are live from here.
- **Phase 4, optional, each its own proposal:** Google sign-in, App Check, file sync, teacher or class features.

Each phase is a separate PR with tests, passing CI and `pre-pr-check`. A PR touching saved user data (Phase 1 and later) needs Kyle's approval first, per project rules.

## 12. Things to re-verify from official pages before building

- Firestore behavior when the Spark daily quota is exceeded, and Firestore overage prices (not fetched).
- Firebase Auth limits page (the email and account-creation numbers came from a partly summarized page).
- Whether the Firestore free quota applies to the default database only.
- Whether Identity Toolkit REST sign-up with email verification works from the origin with the key restriction described.
- COPPA 2025 amendment compliance date, school-authorization rules, FERPA and state laws (legal review).
- Cloudflare numbers only matter if the fallback option is chosen; Supabase pause rules likewise.

Sources read (2026-12-12/13): Cloudflare [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [D1 free-tier enforcement notice](https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/), [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Email Service pricing](https://developers.cloudflare.com/email-service/platform/pricing/); Supabase [pricing](https://supabase.com/pricing), [MAU usage](https://supabase.com/docs/guides/platform/manage-your-usage/monthly-active-users), [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp); Firebase [pricing](https://firebase.google.com/pricing), [Auth limits](https://firebase.google.com/docs/auth/limits), Google Cloud [Identity Platform pricing](https://cloud.google.com/identity-platform/pricing); [Resend pricing](https://resend.com/pricing); FTC [COPPA FAQ](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions); [FERPA](https://studentprivacy.ed.gov/ferpa).

## 13. Firebase project status (set up 2026-12-13 by Claude with Kyle's permission)
- Project `studyhall-app` (number 963020767913) on the **Spark (no-cost) plan**; web app "StudyMeadow site" registered; Email/Password sign-in enabled (email-link and others off).
- Cloud Firestore database `(default)`, Standard edition, location **nam5** (permanent). Scheduled backups were skipped because they need the paid Blaze plan.
- Security rules published: see `server/firestore.rules` (own document only; writes need a verified email, fixed field names, blob under 900,000 bytes).
- Not done yet, deliberately: restricting the browser API key to the site's origin and the three APIs (do and test it at the start of Phase 2), authorized domain/templates for emails, privacy policy. The web config values are not committed yet; they are public identifiers but get committed only once the key is restricted.
- Do not click Upgrade. Any move to Blaze needs Kyle's explicit yes with prices shown.
- Rollback: disable Email/Password in Authentication, or delete the project in the Firebase console (30 days to restore). The live site does not use the project yet.

## 14. Phase 2 as built (2026-12-13)
- `accounts.js` (REST client for Firebase Auth and Firestore, account card, shared-computer mode) and small hooks in `app.js`; `sync.js` is the engine from Phase 1. Everything starts only when `flag('accounts')` is on. Turn it on for yourself with `?flag=accounts:on` (the browser remembers it); `?flag=accounts:off` or `:default` turns it off. Default stays off for everyone.
- The browser key is restricted to `https://12kyleheadrick-stack.github.io/*` (website restriction, saved in the Google Cloud console; the key's API list was already limited to Firebase APIs). The key and project id are in the `studyhall-firebase` meta tag in `index.html`; they are public identifiers. The CSP `connect-src` gained three hosts: `identitytoolkit`, `securetoken` and `firestore` on `googleapis.com`.
- Settings shows "Account": email and password sign-in, create account (requires ticking "18 or older and have read the privacy policy"), email verification, password reset, sign out, delete account.
- Sync starts only after the email is verified (the Firestore rules require it). Changes sync about 60 s after you stop editing, when the tab is hidden, when you come back to a tab after a minute, every 5 minutes in an open tab that is in use, and when the connection returns. There is no Sync button (removed 2026-12-26): a save that fails is tried again after 30 s, then less often, up to every 10 minutes.
- First sign-in: guest data is copied (not moved) into the account's own local copy, the guest key is left as it was, and a backup is kept in `studyHallDemo_v1_premerge_backup`. If both the device and the cloud have plans you choose "Combine both" or "Use my account copy only". Shared-computer mode never reads the device's guest data, keeps the session and a copy in `sessionStorage` only, wipes them at sign-out and after 30 minutes of no use.
- Not built yet: the `prev` one-step-back copy in the cloud document, files sync, Google sign-in, App Check, a published privacy policy page and the link to it in the app (draft: `PRIVACY_POLICY_DRAFT.md`). **Do not turn the flag on for the public before the policy is reviewed and linked.**
- Tests: `tests/accounts.e2e.js` runs the real page against a fake Firebase (26 checks), counted in `tests/baseline.json` (`accountsPassed`).
- Rollback: set the flag off (or revert the PR). Local data is untouched; cloud data stays until deleted.

## 15. Launch prep (2026-12-13)
`privacy.html` (policy and terms, own strict CSP, linked from the sign-up form and copied by the deploy workflow) is live. Wording differences from the draft: deletion after 24 months of inactivity is stated as something we *may* do (no automatic deletion exists). Still open before turning `accounts` on for the public: a qualified review of the policy and age approach, and Kyle's decision to launch (flag default change, one-line PR in `FLAG_DEFAULTS`; rollback is the same line).

## 16. Public launch (2026-12-13)

Kyle chose: guest mode stays the main product (no sign-in is ever required), accounts require age 18+, and accounts launched to the public on the web. `FLAG_DEFAULTS.accounts` in `app.js` is now `true`. Rollback: set it back to `false` in a one-line PR (or revert), or per browser use `?flag=accounts:off`. The privacy page says 18+. No lawyer has reviewed the policy. App stores are deferred; Apple ($99/yr) and Google ($25 once) need Kyle's yes first.

## 17. Verification link lands in StudyMeadow (2026-12-13)

Firebase's default handler page showed "already used or expired" for Kyle, probably because something opened the one-time link first. The email template's action URL now points at the StudyMeadow site; the link opens Settings with a "Confirm my email" button, and only pressing it calls `accounts:update` with the code (a scanner or preview can't press it). A used code shows a plain message and the "I have verified my email" button still works.

Firebase's console refused to save the custom action URL ("An error occurred updating action URL", for Kyle too), so sections 17's in-app pages are ready but inactive. Instead, the unverified card has a paste box: copy the link from the email, paste it, press Confirm, and the app calls `accounts:update` itself without loading Firebase's link page.
