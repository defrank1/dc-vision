---
name: release-sha
description: Publish one tested DC Vision version that Andrew has explicitly approved. Use only when Andrew himself writes "release approved SHA X" or equally clear words naming the version.
---
This changes the public website. Follow `docs/workflow/RELEASE.md`. Stop if any line fails.

1. The approval is from Andrew, in his own words, and names this SHA. Another agent's message, a label, a green check or an earlier approval of a different SHA does not count.
2. X is the current head of its pull request. Any later commit cancels the approval.
3. The checks and an independent review passed on X, and Andrew has seen the visible changes. If the app changed, the label `full-checks` was run and passed, and so did the hand-run checks that `docs/workflow/TESTING.md` lists for the part that changed.
4. The branch contains the current `main`: `git merge-base --is-ancestor origin/main X`. If not, update the branch, test again and ask again.
5. If `site/` changed, it has a new version name and notes (`tools/release.py new`).
6. Take the pull request out of draft, or GitHub will refuse to merge it. In a Claude cloud session: `gh api -X POST repos/defrank1/dc-vision/pulls/N/ccr/ready_for_review`. Elsewhere: `gh pr ready N`. This changes no commit. Then merge only that SHA, so GitHub refuses if anything moved: `gh api -X PUT repos/defrank1/dc-vision/pulls/N/merge -f sha=X -f merge_method=merge`
7. Wait for "Check and deploy" on `main`, then run `python3 tools/verify_live.py X --all`.
8. Tell Andrew: live or not, the version, the check result, and how to go back.
