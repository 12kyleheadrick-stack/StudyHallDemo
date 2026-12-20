#!/usr/bin/env bash
# Asks the Worker whether Kyle has something to do and opens a GitHub issue, which emails Kyle. Run daily by workflows/premium-check.yml.
# This repository is public, so an issue never contains figures. API and WAIT can be set for testing.
set -euo pipefail
API="${API:-$(sed -n 's/.*name="studyhall-video-api" content="\([^"]*\)".*/\1/p' admin.html)}"
[ -n "$API" ] || { echo "No server address in admin.html"; exit 1; }
MONTH="${MONTH:-$(LC_ALL=C date -u "+%B %Y")}"
TITLES="$(gh issue list --state all --limit 200 --json title,state --jq '.[] | .state + " " + .title')"

# The month is part of the title, so an old issue that was left open never hides a new warning.
say() { # 1: title. 2: "once" = not again this month, also after Kyle closed it. Otherwise: again if it was closed and is still true
  local title="$1 ($MONTH)"
  if grep -qxF "OPEN $title" <<<"$TITLES" || { [ "${2:-}" = once ] && grep -qxF "CLOSED $title" <<<"$TITLES"; }; then echo "Already sent: $title"; return; fi
  gh issue create --title "$title" --body "Open your dashboard for the details: https://studymeadow.app/admin.html"
}

level="" answer=""
for try in 1 2 3; do
  answer="$(curl -fsS --max-time 20 "$API/premium/health" || true)"
  level="$(grep -oE '"level":"(ok|off|soon|now)"' <<<"$answer" | cut -d '"' -f 4 || true)"
  if [ -n "$level" ]; then break; fi
  if [ "$try" != 3 ]; then sleep "${WAIT:-30}"; fi
done

case "$level" in
  soon) say "Premium: add AI money soon" once ;;
  now) say "Premium: add AI money now" once ;;
  "") say "Premium: the server did not answer" ;;
esac
if grep -q '"problems":true' <<<"$answer"; then say "Premium: something needs a look"; fi
echo "Level: ${level:-no answer}"
