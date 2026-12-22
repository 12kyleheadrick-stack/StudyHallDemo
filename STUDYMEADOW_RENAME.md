# StudyMeadow rename: what changed, how to buy the domain, how to switch

Status (2026-12-14, update): studymeadow.app was bought by Kyle on Cloudflare Registrar; the Worker now accepts a comma-separated list of origins (new + github.io). Remaining steps are tracked in the project thread. Earlier: the app name is now **StudyMeadow**. The site still lives at
https://12kyleheadrick-stack.github.io/StudyHallDemo/ and keeps working. Nothing was done to the Worker or Firebase.

## 1. What changed in this PR
- Everything a student sees: header, welcome text, page title ("StudyMeadow – Smart Study Planner"), install name on phones (manifest `name` / `short_name`), theme list, messages, privacy page, calendar export label.
- Docs: README, CLAUDE.md, PROJECT_CONTEXT.md, SYSTEM_ARCHITECTURE.md, PRIVACY_POLICY_DRAFT.md.

## 2. What was left alone on purpose (renaming would lose data or break things)
| Item | Why it stays |
|---|---|
| `localStorage` keys `studyHallDemo_*`, `window.StudyHall*` names | Renaming the keys would hide every student's saved plans. |
| Theme id `studyhall` | Saved in students' settings; only its label changed. |
| Calendar event ids (`@studyhall`) | Changing them would duplicate events in calendars that already imported. |
| Service worker cache name `studyhall-v1` | Internal; sw.js deletes old ones on its own. |
| Repo name `StudyHallDemo` and the GitHub Pages URL | The site address depends on it. Rename only with Kyle's yes. |
| Worker name `studyhall-youtube-proxy` and its URL | Renaming a Worker changes its URL; not needed. |
| Firebase project `studyhall-app` | Project ids cannot be renamed. The display name can be changed in the console (free). |
| Support email `studyhall.helpdesk@gmail.com` | The mailbox exists. The privacy page still shows it; consider a new address later. |
| Old docs (DECISIONS.md, team/, qa/, simtest/) | They are history. |

## 3. Guide for Kyle: buy studymeadow.app and connect it (about 20 minutes, plus up to a day for DNS)
Cost: about $8.20 for the first year, then about $14.20 per year (prices from the research thread; confirm at checkout). GitHub Pages hosting and the HTTPS certificate stay free. Nothing renews unless you leave auto-renew on.

Before buying: search the name for free at https://tmsearch.uspto.gov (look for "StudyMeadow" and "Study Meadow" in education or software). This is a practical check, not legal advice.

1. Pick a registrar and buy `studymeadow.app` (Cloudflare Registrar, Namecheap or Porkbun are all fine). Turn **auto-renew off** if you only want one year. Do not paste card details into any chat.
2. In the registrar's DNS settings add these records for the bare domain (`@`):
   - Four **A** records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - Four **AAAA** records: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - One **CNAME** record: name `www`, value `12kyleheadrick-stack.github.io`
   (Check GitHub's current list first: docs.github.com, "Managing a custom domain for your GitHub Pages site".)
3. On GitHub: repo Settings > Pages > Custom domain, type `studymeadow.app`, Save. Wait for the green "DNS check successful" (minutes to a day).
4. Tick **Enforce HTTPS** (free certificate, appears once DNS is checked).
5. Tell the assistant "domain connected". Do not do this before the follow-up in section 4 is merged (see the warning there).

How to undo: remove the custom domain in repo Settings > Pages, delete the DNS records, and turn off auto-renew. The github.io address keeps working again straight away. The domain fee is not refundable after the registrar's grace period (usually 5 days), so decide before buying.

## 4. Follow-up spec: switching once the domain is bought (not started)
**Warning, saved data:** a browser keeps each address's data separately. Once the custom domain is on, GitHub redirects the old github.io address to it, and guest students' plans stored under the old address will not appear on studymeadow.app. So this must go in order:
1. **Before connecting the domain** (small PR, needs Kyle's yes because it touches saved data): a notice in the app for a few weeks, "StudyMeadow is moving to studymeadow.app. Download your backup now, then import it there." Reuse the existing Export / Import and the backup reminder. Account users are fine (their plans are in the cloud).
2. Connect the domain (section 3).
3. Then, the code and settings that name the old address (one PR plus two console steps):
   - `wrangler.toml` `ALLOWED_ORIGIN` is a single value. Change the Worker to accept a short list (old and new address), deploy from the PC (`npx wrangler deploy`; rollback `npx wrangler rollback`), then drop the old one later. Needs the PC session.
   - Firebase console > Authentication > Settings > Authorized domains: add `studymeadow.app` (free). Keep the github.io one until the move is done. The action-link address (`/__/auth/action`) setting from the earlier note should use the new domain.
   - Google Cloud console > the browser API key > website restriction: add `https://studymeadow.app/*` next to the existing one.
   - `index.html` CSP: it uses `'self'`, so it needs no change; the Worker and Firebase hosts stay. `tests/proxy.test.mjs` pins the exact CSP, so change both together if that ever changes.
   - `manifest.webmanifest` uses relative paths, so installed copies keep working, but people who installed the app from github.io must reinstall from the new address.
   - `simtest` and QA workflows build the github.io address from the repo name; point them at the new address or keep testing github.io.
   - Privacy page and `PRIVACY_POLICY_DRAFT.md`: add the new address; consider a new support email.
   - Optional: rename the GitHub repo (the old address then stops working, so not before the domain is live).
4. Check after switching: sign in, sign up email link, video search (CORS), install prompt, export/import, schedule export.
Estimated work: about 45 minutes of assistant time, plus about 10 minutes of Kyle's clicks in the two consoles.

## 4. Second pass (2026-12-22)
Remaining "StudyHall" wording in docs, agent files, catalog headers, test comments and the simtest report title now says StudyMeadow. The help email is now studymeadow.helpdesk@gmail.com (privacy page, terms, Premium help link, privacy draft). Still kept on purpose: everything in the table above (storage keys, `window.StudyHall*` names, theme id `studyhall`, Worker and Firebase names, repo name) plus meta tags `studyhall-video-api` / `studyhall-firebase`, `STUDYHALL_CONFIG`, bot user names `studyhall-simtest`, and old history in DECISIONS.md, team/records and qa/reports.
