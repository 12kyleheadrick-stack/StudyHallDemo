---
name: mobile-compatibility
description: Device and browser matrix with what was actually tested
---
# Compatibility matrix
| Device profile | Engine | Tested how | Result 2026-12-15 |
|---|---|---|---|
| iPhone SE 320x568 | Chromium emulation | qa/mobile-audit.js | No overflow; tap-size findings |
| iPhone 13 390x844 | Chromium emulation | same | same |
| Pixel 7 412x915 | Chromium emulation | same | same |
| iPad 820x1180 (custom viewport, touch) | Chromium emulation | same | Desktop layout, top nav |
| iPhone 13 landscape | Chromium emulation | same | Top nav, no overflow |
| Real iPhone, Safari browser tab (iOS, dark mode) | real device | 17 screenshots from Kyle, 2026-12-15 | 7 layout findings, MB-7 to MB-13; every screen opens and works |
| Real Android Chrome | none in cloud | NOT TESTED | Needs Kyle's phone |
| iOS "Add to Home Screen" install, Android install prompt | none | NOT TESTED | Manifest and icons pass `tests/pwa.e2e.js` |
To check on a real phone: open the live site, add to Home Screen, turn on airplane mode, reopen, start the timer, lock the screen for a minute.
