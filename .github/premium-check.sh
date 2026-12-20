#!/usr/bin/env bash
# Asks the Worker whether Kyle has something to do and opens a GitHub issue, which emails Kyle. Run daily by workflows/premium-check.yml.
# This repository is public, so an issue never contains figures. API and WAIT can be set for testing.
set -euo pipefail
API="${API:-$(sed -n 's/.*name="studyhall-video-api" content="\([^"]*\)".*/\1/p' admin.html)}"
[ -n "$API" ] || { echo "No server address in admin.html"; exit 1; }
OPEN_TITLES="$(gh issue list --state open --limit 200 --json title --jq '.[].title')"

say() { # opens an issue unless one with this title is still open
  if grep -qxF "$1" <<<"$OPEN_TITLES"; then echo "Already open: $1"; return; fi
  gh issue create --title "$1" --body "Open your dashboard for the details: https://studymeadow.app/admin.html"
}

level="" answer=""
for try in 1 2 3; do
  answer="$(curl -fsS --max-time 20 "$API/premium/health" || true)"
  level="$(grep -oE '"level":"(ok|off|soon|now)"' <<<"$answer" | cut -d '"' -f 4 || true)"
  if [ -n "$level" ]; then break; fi
  if [ "$try" != 3 ]; then sleep "${WAIT:-30}"; fi
done

case "$level" in
  soon) say "Premium: add AI money soon" ;;
  now) say "Premium: add AI money now" ;;
  "") say "Premium: the server did not answer" ;;
esac
if grep -q '"problems":true' <<<"$answer"; then say "Premium: something needs a look"; fi
echo "Level: ${level:-no answer}"
