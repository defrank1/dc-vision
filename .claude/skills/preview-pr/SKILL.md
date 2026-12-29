---
name: preview-pr
description: Prepare a marked preview of a DC Vision pull request that Andrew can open. Use when asked to "prepare preview for PR N". Never touches the live site.
---
1. Get the head SHA. Confirm the pull request is from this repository, not a fork.
2. The download can be fetched by anyone signed in to GitHub. If the work holds designs or images Andrew has not agreed to show, ask him first, or offer the local way in `docs/workflow/RELEASE.md`.
3. Add the label `preview`: `gh api repos/defrank1/dc-vision/issues/N/labels -f 'labels[]=preview'`. GitHub then builds that commit, checks it and attaches a download for 14 days. Each later push rebuilds it. Adding a label restarts the checks under way, so add any others you need in the same command.
4. When "Preview build" is green, find the run under the pull request's checks and give Andrew its link.
5. Tell him the commit on the label, the views worth looking at, and how to open it (`docs/workflow/OPERATOR-GUIDE.md`). Call it a download, not a website.
