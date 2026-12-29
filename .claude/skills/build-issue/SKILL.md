---
name: build-issue
description: Build an approved DC Vision issue on its own branch, up to a draft pull request. Use when asked to "build approved issue N" or to carry on with one.
---
1. Confirm Andrew approved the scope, in this conversation or in words he wrote on the issue. If not, use plan-issue.
2. Look for work under way: open pull requests, and branches for this issue. If there is some, continue it or stop. Never take over another session's branch.
3. Start from the current `main` on a new branch or worktree. Note the starting SHA.
4. List the files this work owns in the draft pull request before others start. See `docs/workflow/ENGINEERING.md`.
5. Build it, yourself or with the `developer` agent. Default to one builder. At most two helpers, only on files that do not overlap.
6. Run the checks that fit, from `docs/workflow/TESTING.md`. Commit. Push the branch and open a **draft** pull request with the template filled in.
7. Hand it to review-pr with fresh eyes. Fix what comes back and have it tested again. After two rounds, stop and report what is left.
8. Tell Andrew: the link, what he will see, what was tested on which SHA, what is open, and the one thing you need from him.

Do not merge or publish.
