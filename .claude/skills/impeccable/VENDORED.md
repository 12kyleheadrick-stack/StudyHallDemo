# Vendored copy

Source: https://github.com/pbakaus/impeccable (`.claude/skills/impeccable`), commit 6a5c946804d4429fbc04662917b5f1d1cd276be9, skill version 4.13.8. License: Apache 2.0 (see LICENSE).

Not copied on purpose: the upstream `.claude/settings.json` (it registers hooks that run on every session start, edit and stop) and the upstream `.claude/agents/`. Do not add them without Kyle's approval.

Safety notes (reviewed 2026-12-13): the `scripts/impeccable` launcher downloads a native engine from github.com/pbakaus/impeccable releases only when the skill is invoked, and refuses it unless its SHA-256 matches `scripts/engine-checksums.txt`. Cloud upload features of the engine need an Impeccable account sign-in plus per-kind opt-in; none is set up here. To update, re-copy from upstream and re-review.
