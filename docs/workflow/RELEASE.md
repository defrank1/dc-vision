# Preview, publish, go back

## Preview
A preview is one exact commit at the live web path (`/dc-vision/`), with a red "PREVIEW" label. **There is no hosted preview address yet.** Two ways to open one:

**Download.** Add the label `preview` to the pull request. GitHub builds the latest commit, checks it, and attaches a file named `preview-<commit>` to the "Candidate" run for 14 days. Anyone signed in to GitHub can download it, so do not use it for designs that are still private. Unzip, then in Terminal, inside that folder: `python3 start-preview.py`.

**From a copy of the repository.** Double-click `Preview on Mac.command`, or run `python3 tools/preview.py --serve`. Add `--ref <commit>` for another version, or `--working` for changes not yet committed. Nothing leaves the computer.

`python3 tests/preview_check.py` proves the copy matches the commit and that a cold start, a refresh, a deep link and the background worker all work.

### If Andrew wants a link to share
GitHub Pages gives a repository one site, and ours is the live one. A separate address needs a second repository, which would be public and free. Andrew would first confirm (1) creating it and (2) that anyone can see it. After that:
1. Create `dc-vision-preview` and turn on Pages with "GitHub Actions" as the source.
2. Add one workflow there, started by hand with a commit from this repository. It checks out that commit, runs `tools/preview.py` and publishes `build/preview/dc-vision`. The map data passes through and is never committed there.
3. The address would end in `/dc-vision-preview/`. Run `python3 tests/site_smoke.py <address>` against it. The site uses only relative addresses, so the different path should not matter, but that has not been tried.

## Publish
Whatever lands on `main` is published by `.github/workflows/deploy.yml`, if its checks pass. More in [GITHUB.md](../GITHUB.md).

Before: Andrew names the exact commit; its checks passed; someone independent reviewed it; it contains the current `main`; if `site/` changed it has a new version name (`python3 tools/release.py new <name> "<what changed>"`) and the longer checks in [TESTING.md](TESTING.md) passed. **A later commit cancels the approval.** The steps are in `.claude/skills/release-sha/SKILL.md`.

## Is the live site the right one?
```bash
python3 tools/verify_live.py round-8          # pages and code against that version
python3 tools/verify_live.py round-8 --all    # every file, about 150 MB
python3 tests/site_smoke.py https://defrank1.github.io/dc-vision/
```

## Go back
On GitHub: **Actions**, **Check and deploy**, **Run workflow**, type a version such as `simple-5`, **Run workflow**. This changes only the website. The next push to `main` publishes the latest again, so also undo the change on `main` through a pull request. Then run `verify_live.py` with the version you went back to.

`simple-1` to `simple-4` open without corridor streets, because their old transit file could not be shared.

Going back skips the checks, because older versions passed their own. As of December 29, 2026 the tags `round-7f`, `simple-1` to `simple-5` and `round-8` exist. Going back has **not** been rehearsed on the live site.
