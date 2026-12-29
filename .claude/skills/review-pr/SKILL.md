---
name: review-pr
description: Test and review a DC Vision pull request independently. Use when asked to "review PR N" or before asking Andrew to approve one.
---
1. Get the exact head SHA: `gh api repos/defrank1/dc-vision/pulls/N --jq .head.sha`. Check it out in a separate worktree, never over someone's work.
2. If this session wrote the change, it cannot be the independent reviewer. In a Claude Project, ask for a fresh thread. In Claude Code, use the `tester` agent, then the `reviewer` agent, and give them the issue and the SHA, not your opinion of the work.
3. If neither is possible, do it yourself and label it **self-review**. Offer this for a new session: "Review PR N of defrank1/dc-vision. You did not write it. Follow .claude/skills/review-pr."
4. Do not fix anything. Send findings to the builder. After a fix, test the new SHA again.
5. Report: SHA, PASS / FAIL / NOT RUN for each acceptance line, findings by severity with file and line, and whether it is ready for Andrew to look at.

Never approve or merge.
