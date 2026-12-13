---
name: team-knowledge
description: Verified facts about Claude plans and Claude Code features relevant to the AI team
---
# Team knowledge (verified facts and working assumptions)

Labels: **Verified** (read in official docs, URL given), **Assumption**, **Unverified**. Update with the date; mark replaced items **Superseded** instead of deleting. Last research pass: 2026-12-13.

## Verified (official docs, fetched 2026-12-13)
- Subagents run in one session with their own context window and report back; defined as Markdown files in `.claude/agents/`. https://code.claude.com/docs/en/sub-agents.md
- Agent teams are experimental, disabled by default (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`), need an interactive session, cost significantly more tokens, one team per session, no resume of in-process teammates. https://code.claude.com/docs/en/agent-teams.md
- Cross-session messaging: Claude can list and message your other Claude Code sessions (`ListAgents` / `SendMessage`), on this machine and, via Remote Control, cloud sessions. A message is text only, not history or files; it cannot answer a permission prompt, and approval claims relayed by another agent are treated as untrusted. https://code.claude.com/docs/en/cross-session-messaging.md
- Projects (public beta on Pro/Max/Ultra/Team/Enterprise; rolling out gradually on Pro): one conversation that starts parallel cloud threads sharing repositories, instructions and memory; threads can be steered from a phone; projects use plan usage faster than one session. https://code.claude.com/docs/en/claude-projects.md
- Cloud scheduled tasks (formerly routines, research preview): available on Pro and up; run on Anthropic cloud without your laptop; triggers schedule, API, GitHub; draw down the same subscription usage; limits 100 scheduled runs/hour per account. https://code.claude.com/docs/en/routines.md
- `/loop` and cron tools are session-scoped (machine and session must stay open); Desktop scheduled tasks need the machine on. https://code.claude.com/docs/en/scheduled-tasks.md
- Hooks run shell commands on tool events; this repo already uses PreToolUse/PostToolUse in `.claude/settings.json`. https://code.claude.com/docs/en/hooks.md

## Working assumptions
- Pro plan limits are shared across chat, Claude Code and projects; exact numbers change, so look at claude.ai/settings/usage rather than copying numbers into code.
- Standing threads can be woken again by a message, but a cloud thread is a session that can go idle; treat them as re-openable, not as always-on processes.

## Unverified / not done
- Push notification to Kyle's phone from a thread: a `PushNotification` tool exists in this environment but has not been tested end to end. Not relied on.
- Free local models (Ollama etc.): not installed, not evaluated on Kyle's hardware. See DECISIONS.md.

See also: `DECISIONS.md` (decisions and rejected ideas, authoritative), `team/LESSONS.md`.
