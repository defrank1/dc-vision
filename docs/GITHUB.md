# How the website is updated

**One rule: whatever is on the `main` branch is the live website.** A push to `main` starts the workflow in `.github/workflows/deploy.yml`:

1. It looks for credentials, files that may not be shared, and broken links.
2. It runs the zoning and housing tests, then opens the site in a real browser.
3. If everything passes, it publishes the `site` folder, and only that folder. If anything fails, the live site stays as it was.
4. It adds a tag and a release for the version, if it is new.

## At the end of a development round

> Since December 29, 2026, work goes through a branch, a pull request and Andrew's approval of one exact version: see [RELEASE.md](workflow/RELEASE.md). Use only the first way in step 3, and skip step 4. Do not commit straight to `main`.

Claude does steps 1 to 3.

1. Set the version: `python3 tools/release.py new simple-6 "What changed"`. Add more lines to `CHANGELOG.md` if needed.
2. Check: `python3 tools/check_site.py`, the tests that fit the change, and `python3 tests/site_smoke.py`.
3. Put the files in your repository folder, in one of these ways:
   - **Claude pushes to GitHub.** Connect GitHub to Claude and allow this repository. Claude pushes a branch and opens a pull request. You press Merge.
   - **Claude writes to the folder on your Mac.** Open the chat in the Claude desktop app and add the repository folder.
   - **You unzip a round ZIP.** In Terminal: `python3 tools/apply_round.py ~/Downloads/THE-FILE.zip`
4. In GitHub Desktop, look at the changed files, write a short summary, click **Commit to main**, then **Push origin**.
5. On GitHub, open **Actions**. A green check means it is live.

## Go back to an older version

1. On GitHub: **Actions**, **Check and deploy**, **Run workflow**.
2. Type the version, such as `simple-5`, and press **Run workflow**.

This changes only the website. The next push to `main` publishes the latest version again.

Versions `simple-1` to `simple-4` open without corridor streets, because their old transit file could not be shared.

## Limits

GitHub Pages allows a 1 GB site and asks sites to stay under 100 GB of traffic a month. One visit that used both modes downloaded about 37 MB in a test, so that is roughly 2,700 such visits a month.
