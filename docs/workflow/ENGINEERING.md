# How the work is organized

## Roles
| Role | Does | Does not |
|---|---|---|
| **Andrew** | Approves scope, designs and each release | Routine engineering |
| **Lead** (the session or Project thread with the task) | Scope, file assignments, the branch, the final report | Approve for Andrew |
| **Developer** | Edits only assigned files | Widen the task |
| **Tester** | Writes checks from "Done when", then runs them | Fix what it finds |
| **Reviewer** | Reads the actual diff; for visible changes, judges the design | Fix what it finds |

In a **Claude Project**, use what is there: the coordinator starts threads, each thread has its own copy of the repository, and a fresh thread is the independent reviewer. In **Claude Code**, `.claude/agents/` has the developer, tester and reviewer. **Anywhere else**, paste the text of those files as the role.

Default: one builder, then a fresh review. At most two helpers at once, only on separate files. The agent files ask for Sonnet for building and testing and Opus for review. If a model is not available, use the session's own. Nothing here calls a paid API.

If nobody independent is available, say **self-review** in the pull request. Two rounds of fixes, then report what is left.

## Keeping out of each other's way
- One task, one branch, one lead. Its pull request lists the files it owns.
- Before starting, check open pull requests for the same files. If they overlap, wait or agree who goes first.
- `site/app.js`, `site/buildings.js`, `site/homes.js` and `site/simple/simple.js` have very long lines, so two people editing one of them will conflict. Treat each as one person's at a time.
- On one computer: `git worktree add ../dc-vision-N -b issue-N origin/main`.
- Only the lead of a release publishes, and only one release at a time.

## Picking up after a break
The pull request's "Where this stands" section is the record: last tested commit, what is left, what waits for Andrew. Update it whenever you stop. Commit and push first; cloud copies are temporary.

## What is enforced, and what relies on people
| Rule | How it holds |
|---|---|
| A failed "Check and deploy" is not published | **Enforced** by GitHub |
| A pull request from a fork cannot publish or read secrets | **Enforced** by GitHub |
| A branch in this repository cannot publish before it is merged | **Set in the workflow files, which the branch itself can edit.** So it depends on review of any change under `.github/`. `tests/workflow/config.test.py` flags loosened publish rules, secrets and write access, but a branch could edit that too |
| Preview and full checks run only for this repository's own branches, after someone with rights adds a label | **Enforced** |
| A release merges only the approved commit | **Enforced at the moment of merging** if the release skill's command is used. The Merge button does not check it |
| Nothing reaches `main` without Andrew's approval | **Instruction only.** `main` has no protection, so anyone with write access can push to it |
| Scope approval, design approval, independent review, disjoint files | **Instruction only** |
| A later commit cancels an approval | **Instruction only**, apart from the merge command above |

Andrew could make "pull request and green check required" a GitHub rule on `main`. That has not been done and was not part of this setup.

## What starts working only after the setup is merged
- The issue form and the pull request template: GitHub reads them from `main`.
- `CLAUDE.md`, the skills and the roles, for every new session that starts from `main`. Until then they exist only on the setup branch.
- "Candidate" checks and the two labels, for other pull requests. The setup pull request already uses them.

Merging it also starts "Check and deploy", which publishes the same `site` files again. No new version is tagged, because `round-8` is already released.

## What runs where
- **By itself on GitHub:** the checks on each pull request; publishing when `main` changes; the preview and full checks once their label is on.
- **Only while a Claude session is working:** planning, building, reviewing, fixing, answering. No agent runs on a schedule, and nothing starts from the text of an issue.
