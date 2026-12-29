# Running DC Vision in plain English

For Andrew. Open the DC Vision project in Claude and write what you want. These also work in any Claude session connected to this repository.

| Say this | What happens | What comes back |
|---|---|---|
| `Plan issue 14` | It reads the code. Nothing changes | A one-page plan and any question for you |
| `Build approved issue 14` | Work on a separate branch | A draft pull request with test results |
| `Review PR 15` | Someone who did not build it tests it and reads the changes | Problems, worst first |
| `Prepare preview for PR 15` | GitHub builds a marked copy | A download link and what to look at |
| `Release approved SHA abc1234` | **The live site changes** | Whether it is live, and how to go back |

The numbers are examples. GitHub shows the real ones beside each [issue](https://github.com/defrank1/dc-vision/issues) and [pull request](https://github.com/defrank1/dc-vision/pulls).

New idea? `Write an issue for: <your idea>`. Then `Plan` it.

**You decide three things:** what gets built, whether a design is good, and which exact version goes live. Green checks are not approval. If anything changes after you approve a version, you will be asked again.

## Look at a preview on your Mac
1. Click the preview link, sign in to GitHub, and download the file under **Artifacts**. Unzip it.
2. Open Terminal. Type `cd` and a space, drag the folder in, press Return.
3. Type `python3 start-preview.py` and press Return. The map opens with a red PREVIEW label. If your Mac says it needs developer tools for Python, accept once and repeat.
4. Press Control-C in Terminal to stop.

Then go through the [visual checklist](TESTING.md#fifteen-minutes-with-your-own-eyes).

## If your usage runs out, or a conversation ends
Nothing is lost once it is on GitHub. In a new conversation:

`Read CLAUDE.md, then PR 15 and its "Where this stands" section. Tell me where it stands and carry on.`

## Two people at once
Give each person a different issue. Before starting: `Which files does each open pull request own? Does issue 14 overlap?` If it does, one waits. Never have two conversations build the same issue. To take over: `Take over PR 15. The other conversation has stopped.`

## If the live site looks wrong
`The live site looks wrong. Put back round-8.` Or do it yourself: [Go back](RELEASE.md#go-back).

## Cost
GitHub says its [standard checks are free for public repositories](https://docs.github.com/en/billing/concepts/product-billing/github-actions). It does not say clearly whether stored downloads count toward a limit, so previews are deleted after 14 days. No paid service is used. Claude's work counts toward your usual usage. Nothing runs on its own except GitHub's checks.
