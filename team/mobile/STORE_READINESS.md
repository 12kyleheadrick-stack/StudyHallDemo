---
name: store-readiness
description: Plan only for App Store and Google Play; nothing bought or submitted
---
# Store readiness plan (for Kyle to decide later)
Status: ON HOLD. Kyle said to leave store work alone until he is ready. No accounts, no spending, no submissions.
Option A (recommended if ever): wrap the existing site with Capacitor (open source, MIT). Same code, native shell; adds notifications, share and wake lock plugins. Needs a Mac for iOS builds (or a cloud build service, which can cost money: ask first).
Option B: stay a PWA only. $0. Installable from the browser on both platforms.
Costs if Kyle says yes: Apple Developer Program $99/year, Google Play $25 once. Both need his own identity and payment (he enters it himself; no keys or passwords in chat).
Before submitting: privacy policy link in app (exists), data-safety and privacy answers, account deletion flow check (accounts exist), icons (exist in `icons/`, plus a 1024 px set in the project files), screenshots per device size, TestFlight and Play internal testing, crash monitoring plan (none exists today), rollback = previous build or halt rollout.
Apple may reject a thin web wrapper; native-feeling features (F-2, F-3) help. Verify current fees and rules from official pages when Kyle decides (verify-external-claims).
