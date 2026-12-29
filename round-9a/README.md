# Round 9A, preserved as it was

Ten design studies for new housing, two materials each, with the review page, the drawing code and the script that makes the pictures. **These are unapproved studies.** None is part of the public map, and nothing here is published: the website is made from `site/` only.

- `preview/` is the complete original preview, 495 files. Do not edit it. Later work belongs somewhere else.
- `preview.sha256` is the original list of SHA-256 fingerprints, one per file.
- `verify.py` checks the folder against that list.
- `pictures-log.jsonl` records the camera, light and design behind each original picture. The full-size pictures are not here. `capture.py` draws them again.

## Check it
```bash
git clone --branch round-9a --single-branch https://github.com/defrank1/dc-vision.git
cd dc-vision
python3 round-9a/verify.py
```

## Open it
```bash
python3 round-9a/preview/start.py       # then use the review page that opens
```

## Make the pictures again
Needs Playwright and its Chromium. It is slow without a graphics card.
```bash
python3 round-9a/preview/review-tools/capture.py pictures
```

## Where the files came from
The baseline is Round 8, commit `a4dd4da` (tag `round-8`). Of the 495 files, 476 are identical to `site/` at that commit. The other 19 are new in Round 9A: `review.html`, `start.py`, `READ ME FIRST.txt`, `review-tools/capture.py` and the 15 files in `studies/`.

The architectural reference pictures used for this round are private and are deliberately not in this repository.
