---
name: mobile-risks
description: Known mobile risks and unknowns
---
# Mobile risks
- No real-device testing in the cloud; WebKit behavior is unverified. Mitigation: ask Kyle to confirm key findings on his phone; look for a free WebKit runner.
- Phone-only changes can still affect desktop through shared CSS; every PR is checked at desktop widths too.
- Guest data on iPhone browser tabs may be cleared by Safari if unused for a while (MB-3). Mitigation: install nudge, backup reminder, storage persistence request.
- Weak-signal use is slow today (MB-1, MB-2).
- Store wrapper costs money ($99/yr Apple, $25 once Google) and adds review rules; on hold by Kyle.
