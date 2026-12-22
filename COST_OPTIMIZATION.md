# Cost optimization

**Current recurring cost: $0.** Everything fits free tiers. Figures below were read from official pages on 2026-12-12; re-check with the `verify-external-claims` skill before relying on them.

| Service | Used for | Free limit (official) | Our usage | Source |
|---|---|---|---|---|
| Cloudflare static files | Hosting studymeadow.app | Requests for static files are free and unlimited | About 115 files, 14 MB | [Billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |
| GitHub Pages | Standby copy of the site | Site <= 1 GB; soft 100 GB/month bandwidth; 10 min deploy timeout | Three files, ~225 KB | [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) |
| GitHub Actions | Deploy, tests, hourly simtest, daily report | Standard runners free in public repos. (Private repo on the Free plan: $12/month included compute.) | Hourly run ~ 24 per day | [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| Cloudflare Workers | Video proxy | Free: 100,000 requests/day, 10 ms CPU per request, 50 subrequests per request | Tiny | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Cloudflare Cache API | 7-day result cache | Free plan object size up to 512 MB, 50 calls per request | 1 get + 1 put per request | same page |
| Cloudflare KV | Optional extra cache (not configured) | Free: 100,000 reads/day, 1,000 writes/day, 1 GB | Unused | [KV limits](https://developers.cloudflare.com/kv/platform/limits/) |
| YouTube Data API v3 | Video search | Google's page states a default of **100 `search.list` calls/day** and 10,000 units/day for other endpoints; `search.list` and `videos.list` cost 1 unit; resets midnight Pacific | One search + one `videos.list` per uncached topic | [Quota costs](https://developers.google.com/youtube/v3/determine_quota_cost) (page dated 2026-12-03) |

**Verify this one yourself.** Older material (including our Worker's old code comment) says a search costs 100 units of a 10,000 daily quota, which also gives about 100 searches a day, so the practical ceiling is the same either way. Your own number is in Google Cloud Console under IAM & Admin > Quotas for the YouTube Data API.

## Where cost or outage risk really is
1. **YouTube search budget (about 100 new topics a day).** This is the only limit a real user population or a script can hit. It costs no money; it switches suggestions off until reset (app falls back to search links, so nothing breaks).
2. **Hourly simtest** is free while the repo is public. If the repo became private it would use the included $12 of compute (about 2,000 Linux minutes by GitHub's own $0.006/min rate, my arithmetic). Keep the pause switch (`SIMTEST_ENABLED=false`).
3. Cloudflare and Pages limits are far from our usage.

## Zero-cost improvements (ranked)
| Idea | Saves | Effort | Risk | Status |
|---|---|---|---|---|
| Drop `level` and normalize case in the Worker cache key; rank after caching | Up to ~3x fewer searches | Small | Low (Worker redeploy) | Code merged, deploy pending (R1) |
| Pre-curate videos for the 36 library topics into a static file, so the Worker is only for unusual topics | Most traffic uses 0 quota | Medium | Low | Roadmap R2 |
| Per-IP and daily-budget guard in the Worker (Cache API counter) | Stops drain by scripts | Medium | Low | Code merged, deploy pending (R1) |
| Make the hourly simtest every 3 hours | Actions minutes only matter if repo goes private | Trivial | Reports fewer | Optional |

No paid dependency is recommended. Paid alternatives (higher YouTube quota via Google's audit form, Workers Paid) are not needed at this scale.

## Phase 4 simulations

Browser tests use local synthetic files and intercept the link request. The existing reader receives simulated HTML or PDF bytes. Estimated incremental cloud spend for these checks is $0. Local files and typed lists remain available without a reader request.

## Premium payments (2026-12-20, selling off)
- No new service and no fixed cost. Stripe charges only per sale: about $0.66 of $4.99 (2.9% + $0.30, plus 3.5% and 0.7%). Recheck before launch.
- AI stays under `AI_MONTHLY_BUDGET_USD` ($5). One member can use at most $0.75 a month and leaves about $4.33 after fees, so members pay for a higher budget. Raising it needs Kyle.
- Cloudflare's Free plan allows 50 outside requests per run. One check of a member needs at most 9, so the daily check does 5 at a time.
- `premium-check.yml` runs a few seconds a day on GitHub, free for a public repository.
