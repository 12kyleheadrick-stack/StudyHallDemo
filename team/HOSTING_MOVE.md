# Moving studymeadow.app from GitHub Pages to Cloudflare

Status: **switched on 2026-12-22, about 8:35 AM New York.** studymeadow.app is served by the Cloudflare Worker `studymeadow-site`. GitHub Pages still publishes every merge and is the undo copy. Cost of the site: $0 (static files are free on every Workers plan).

## How it is set up now (use this, not Part B)
Cloudflare's dashboard refused a "custom domain" while the GitHub records existed. Instead of deleting them we used a route, which deletes nothing:
1. Worker `studymeadow-site` > Domains: route `studymeadow.app/*`.
2. DNS: the A record `185.199.111.153` is **Proxied**. The other seven apex records are untouched and "DNS only". One proxied record is enough, because Cloudflare [treats all A/AAAA records on that name as proxied](https://developers.cloudflare.com/dns/proxy-status/).
3. DNS: `www` CNAME is **Proxied**, with the redirect rule "www to studymeadow.app" (301, keeps the path and query).
4. SSL/TLS > Edge Certificates: Always Use HTTPS on. Speed > Real user monitoring: disabled. It had added an analytics script to the "not found" page; our security policy blocked it from running.

**Undo (about 5 minutes):** DNS > Records > `185.199.111.153` > switch the orange cloud off > Save. Do the same for `www`. Visitors are back on GitHub Pages. Nothing needs to be typed again. The route can stay; it does nothing while the records are "DNS only".

**Checked right after:** `hosting/check.mjs` on the real address: 713 checks, 0 failed. A plan saved before the switch was still there. Offline reload of `/` and `/index.html` worked. `www`, `http://` and the old github.io address all end at `https://studymeadow.app/`. Not checked: signing in and video search with a real account after the switch (the address is the same, so nothing they check has changed), and an installed copy on a real phone.

Parts A and B below are kept as the record of the original plan.

The address stays `studymeadow.app`, so plans saved in a student's browser stay where they are. Only someone signed in to Kyle's Cloudflare dashboard can edit DNS, so only Kyle can undo it.

## What is in the repo
| File | Job |
|---|---|
| `hosting/stage.js` | The one list of public files. Both workflows use it. It stops if a page or `sw.js` loads a file that is not on the list. |
| `hosting/_headers`, `_redirects`, `404.html` | Cloudflare only: headers, page addresses, the "not found" page. |
| `wrangler.site.toml` | The Worker `studymeadow-site`: files only, no code, no bindings, **no domain**. |
| `wrangler.site.domain.toml` | The same plus the route `studymeadow.app/*`. Only for putting the route back. |
| `.github/workflows/publish-cloudflare.yml` | Publishes after each merge. It never touches the domain. |
| `hosting/check.mjs` | Compares a live copy with the repo: files, types, headers, 404s. Read-only. |
| `tests/hosting.test.mjs`, `tests/hosting.e2e.js` | File list and settings (in run-all); the browser proof of the move (by hand, needs wrangler). |

**Why `html_handling = "none"`.** Every other setting redirects `/index.html` to `/` ([docs](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)). Installed copies start at `/index.html`, and in our browser test that redirect stopped them opening offline. With "none", `/` alone would be a 404, so `_redirects` shows `index.html` there without a redirect (status 200, [docs](https://developers.cloudflare.com/workers/static-assets/redirects/)). `/privacy`, `/terms` and `/admin` also work without `.html`, as on GitHub Pages.

## Part A. Before the switch day (nothing changes for students)
1. **PC session: publish the current version to the test address.** The first copy put there on 2026-12-22 still has the redirect problem and must be replaced.
   ```
   node hosting/stage.js _site_cloudflare --cloudflare
   npx wrangler@4.176.2 deploy -c wrangler.site.toml
   node hosting/check.mjs https://studymeadow-site.12kyleheadrick.workers.dev _site_cloudflare --wait
   ```
   Always pass `-c wrangler.site.toml`. Without it wrangler changes the live video and payments server.
2. Open the test address in a private window: make a sample plan, go offline, reload `/` and `/index.html`. Sign-in and video search do not work on the test address. That is expected: the Firebase key and the video server only accept the real address.
3. **Kyle: create the publishing token** and save it in GitHub (repo Settings > Secrets and variables > Actions) as the secret `CLOUDFLARE_API_TOKEN`. Never paste it in a chat. Add the account id as the *variable* `CLOUDFLARE_ACCOUNT_ID` (not a secret).
   - Best: a token with the **Editor** role on the single Worker `studymeadow-site`. Cloudflare says this is enough for `wrangler deploy` and for later deploys that do not change the domain. It cannot create a Worker, which is why step 1 comes first ([docs](https://developers.cloudflare.com/workers/authorization/workers/)).
   - The "Edit Cloudflare Workers" template also works, but it can change **every** Worker in the account, including the payments server, plus KV and R2 storage ([docs](https://developers.cloudflare.com/fundamentals/api/reference/template/)).
4. Run the workflow "Publish to Cloudflare" by hand once. Its last step checks the published copy.
5. **Kyle, in the dashboard for studymeadow.app:**
   - SSL/TLS > Edge Certificates: the Universal certificate is **Active** and covers `studymeadow.app` and `*.studymeadow.app`. Stop if it is not. Browsers only open `.app` addresses over HTTPS, so a missing certificate means the site is down. ([It is issued even while records are DNS only](https://developers.cloudflare.com/ssl/edge-certificates/universal-ssl/enable-universal-ssl/).)
   - "Always Use HTTPS": on. The old github.io address forwards to `http://studymeadow.app/`.
   - Security > Settings: Email Address Obfuscation **off** ([it is on by default](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/)). Also leave off Rocket Loader, automatic Web Analytics and Bot Fight Mode. They can add scripts to pages. Our pages also send `no-transform`, which blocks the first and the third.
6. Compare the DNS page with the records under "Undo". If anything differs, update this file first.

## Part B. The switch (about 15 minutes)
**1. `www` first.** A Worker on `studymeadow.app` never receives `www` visits ([docs](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)), and serving the site at `www` would give students a second, empty place for plans. So `www` must forward:
   - Rules > Redirect Rules > create a Single Redirect: Request URL wildcard `https://www.*`, target `https://${1}`, status 301, preserve query string on ([Cloudflare's example](https://developers.cloudflare.com/rules/url-forwarding/examples/redirect-www-to-root/)). The Free plan includes 10 such rules ([docs](https://developers.cloudflare.com/rules/url-forwarding/)).
   - DNS: change the existing `www` CNAME from "DNS only" to **Proxied**. Leave its value alone. The rule needs it proxied.
   - Check: `https://www.studymeadow.app/privacy.html?a=1` lands on `https://studymeadow.app/privacy.html?a=1`.

**2. The domain.** Kyle: Workers & Pages > `studymeadow-site` > Settings > Domains & Routes > Add > Custom domain > `studymeadow.app`.
   - Cloudflare creates the new DNS record and a certificate itself.
   - What happens to the old A/AAAA records: Cloudflare's page only says a custom domain cannot be added while a **CNAME** exists on the name. It does not describe A and AAAA records. If the dashboard offers to replace them, accept. If it refuses, delete the eight apex records and add the domain again at once. The site is down between those two clicks.
   - Afterwards the DNS page must show one Worker record for `studymeadow.app` and **none** of the eight GitHub addresses.

**Who can do it**
| Who | Switch | Undo |
|---|---|---|
| Kyle in the dashboard | yes | yes |
| PC wrangler login (Workers and zone read, no DNS edit) | Probably. The [API page](https://developers.cloudflare.com/api/resources/workers/subresources/domains/methods/update/) lists Workers Scripts Write as enough. Whether it may replace A/AAAA records is not documented, and we have not tried. | no |
| Token from the "Edit Cloudflare Workers" template | the same as the PC login (it has no DNS permission) | no |
| One-Worker Editor token | no | no |

## Part C. Checks right after
1. `nslookup studymeadow.app` no longer shows `185.199.*`. Old answers can linger for about 5 minutes. During that time some visitors still get the GitHub copy, which is the same site.
2. `git checkout main`, stage again, then `node hosting/check.mjs https://studymeadow.app _site_cloudflare`. It must report 0 failed. That covers every file, no added scripts or hidden email addresses, page addresses, 404s and that search engines are **not** blocked.
3. In a browser that already had a guest plan: the plan is still there. Then go offline and reload.
4. An installed copy on a phone opens, online and offline.
5. Sign in, sync a change, search for a video, open `/admin.html`.
6. `www` and `https://12kyleheadrick-stack.github.io/StudyHallDemo/` both end at `https://studymeadow.app/`.
7. Publish the new privacy sentence (below).

If 1 to 5 fail and the cause is not clear within 10 minutes, undo.

## Undo if the DNS records were ever removed (not needed today)
1. Workers & Pages > `studymeadow-site` > Settings > Domains & Routes: remove `studymeadow.app`. If its DNS record is still listed on the DNS page, delete it.
2. DNS > Records: put these back, all **DNS only** (grey cloud), TTL Auto:

| Type | Name | Value |
|---|---|---|
| A | `studymeadow.app` (`@`) | 185.199.108.153 |
| A | `@` | 185.199.109.153 |
| A | `@` | 185.199.110.153 |
| A | `@` | 185.199.111.153 |
| AAAA | `@` | 2606:50c0:8000::153 |
| AAAA | `@` | 2606:50c0:8001::153 |
| AAAA | `@` | 2606:50c0:8002::153 |
| AAAA | `@` | 2606:50c0:8003::153 |
| CNAME | `www` | 12kyleheadrick-stack.github.io |

3. Set `www` back to DNS only and turn off the redirect rule.
4. GitHub repo Settings > Pages: the custom domain is still `studymeadow.app`, "Enforce HTTPS" is ticked. If the certificate shows an error, click Remove, type the domain again and Save ([docs](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)).

Guest plans survive the undo too (tested). A bad *publish* does not need any of this: revert the PR, or run `npx wrangler@4.176.2 rollback -c wrangler.site.toml`.

**How long undo stays quick.** GitHub Pages keeps publishing every merge, so its copy stays current. Its HTTPS certificate is the weak point: GitHub may not be able to renew it once DNS points elsewhere. Check it before relying on undo later:
`curl -sI --resolve studymeadow.app:443:185.199.108.153 https://studymeadow.app/` must answer 200 without a certificate error.

## The old github.io address
- Today (checked 2026-12-22) it answers 301 to the same page on `studymeadow.app`.
- GitHub makes that redirect from the **Custom domain** box in Settings > Pages, not from DNS, so it should keep working after the switch. GitHub's docs do not promise it, so it is check C6.
- **Do not clear that box and do not turn Pages off.** Clearing it would show a second copy of the site at github.io with its own, separate saved plans.
- The hourly simulated students start at the github.io address and follow the redirect, so they test the new host without a change.

## Free plan limits
| Limit | Free plan | We use |
|---|---|---|
| Requests for static files | [free and unlimited](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) | all of them: no code runs |
| Files per version | [20,000](https://developers.cloudflare.com/workers/platform/limits/) | about 115 |
| Size of one file | [25 MiB](https://developers.cloudflare.com/workers/platform/limits/) | all of them together are about 14 MB |
| Header rules / redirect rules | [100 / 2,100](https://developers.cloudflare.com/workers/platform/limits/) | 12 / 5 |
| Workers per account | [100](https://developers.cloudflare.com/workers/platform/limits/) | 3 |

Requests become countable only if someone adds code to this Worker. `tests/hosting.test.mjs` fails if that happens. The 100,000 requests a day limit still applies to the video and payments server, as before.

## Hosting usage alerts
- **No usage alert is needed or available for this on the Free plan.** Static files have no quota to run out of and no charge.
- Cloudflare's "Usage Based Billing" alert needs a Professional plan or higher ([list](https://developers.cloudflare.com/notifications/notification-available/)). Budget alerts are for pay-as-you-go accounts, and they only send email, they do not stop spending ([docs](https://developers.cloudflare.com/billing/manage/budget-alerts/)). Do not upgrade to get them.
- Worth turning on, free on all plans: Notifications > **Universal SSL Alert** (certificate trouble). Kyle picks the email address.
- To notice an outage: the hourly simulated-student run already opens the site.

## Privacy text
The hosting sentence in `privacy.html` and the draft changed with the switch. Not checked by a lawyer. If the switch is undone for good, change it back.
