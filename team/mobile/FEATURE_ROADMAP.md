---
name: mobile-feature-roadmap
description: Mobile-only feature ideas that fit a study planner, with cost and fit
---
# Mobile feature roadmap (all $0 unless stated)
| ID | Feature | Fit | Notes |
|---|---|---|---|
| F-1 | Install guidance + storage persistence request | High | See UX-3. No data shape change. |
| F-2 | Screen Wake Lock while the stopwatch or focus timer runs | High | Phone locks mid-session otherwise. Supported in current Safari and Chrome (confirm on caniuse before building). Flag-gated. |
| F-3 | Share/export plan or backup file with the native share sheet (`navigator.share`) | Medium | Backup reminder already exists; one tap to Files/Drive. |
| F-4 | Manifest shortcuts, `id`, categories, screenshots | Medium | Better install sheet on Android. |
| F-5 | Haptic tick on task done | Low | Vibration works on Android only; skip until asked. |
| F-6 | Local reminders ("time to study") | Low | Without a paid push server a web app cannot notify when closed. Only worth doing in a native wrapper. Not planned. |
| F-7 | Camera capture for scan reader | Done? | Photos already accepted by intake OCR; confirm the "take photo" path on phones. |
| F-8 | Biometric lock, widgets, GPS, background sync | Not a fit / needs native wrapper | Revisit only if Kyle approves the store plan. |
Store plan (wrapper choice, signing, TestFlight/Play tracks, costs) is a document for Kyle only: see `STORE_READINESS.md`. Nothing is bought or submitted.
