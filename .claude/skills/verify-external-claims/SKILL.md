---
name: verify-external-claims
description: Check pricing, quota or API facts against official documentation before writing them into code or docs.
---
Before stating any quota, price, limit or endpoint behavior:
1. Fetch the official page (developers.google.com/youtube, developers.cloudflare.com, docs.github.com), not a blog.
2. Quote the number and record the URL and the "last updated" date next to the claim in the doc.
3. If the page and existing code or docs disagree, say so and fix the stale one.
4. If you cannot reach an official page, write "unverified" instead of guessing.
