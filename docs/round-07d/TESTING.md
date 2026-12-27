# Speed test for your Mac

This finds out how fast the new close-up detail runs on your computer. It can only be measured on your Mac. It takes about ten minutes per run, mostly waiting.

## Before you start
- Plug in the charger. Turn off Low Power Mode (System Settings, Battery).
- Close other heavy apps and browser tabs.
- Unzip the project.
- Open **Terminal**. Type `cd ` (with a space after it), drag the project folder into the window and press Return. Then type `python3 start.py` and press Return. Leave that window open.
- On the page that opens, click **Open the sandbox**. If no page opens, go to `http://127.0.0.1:8123/site/index.html`.

## Run it
1. In **Safari**, open the map and wait until the buildings appear.
2. In the panel on the right, scroll to the bottom and click **Compare and measure**.
3. Leave the menu on **Matched: 1440 × 900, one pixel per point**. Click **Run the comparison**.
4. Wait. The map flies the same route again and again, in three looks. It may look blurry or have empty bars beside it. That is expected. Keep the tab in front and don't click the map.
5. When it says **Done**, click **Copy results** and paste into your message. If copying fails, press Command-C, because the text is already selected.
6. Change the menu to **As I use it**. Run it again, copy and paste.
7. Do both runs in **Chrome** too. The address is the same: `http://127.0.0.1:8123/`

That gives four blocks of text. If you only have time for one, do step 3 in the browser you normally use.

To stop at any point, press Escape or click **Cancel**. Your view, your settings and anything you rezoned come back.

## Copy this and fill it in

```
SAFARI, matched:
(paste)

SAFARI, as I use it:
(paste)

CHROME, matched:
(paste)

CHROME, as I use it:
(paste)

Fan or heat noticed? (yes / no)
Anything that jumped, flickered or appeared late during the flight:
```

## Two things to look at with your own eyes
- Click **Fly to the showcase**. Does anything pop in late or jump on the way down?
- When you land, drag to look around, and use A and D to step sideways. Do the fence, steps and windows move past each other the way real ones would?

## What the numbers mean
| Line | Meaning | Goal |
|---|---|---|
| Median frame | A typical frame. 33 ms is 30 pictures a second, 17 ms is 60 | 33 or less |
| p95 frame | 19 frames out of 20 are at least this fast | 50 or less, and no more than 10% over 7B/7C |
| Stalls over 100 ms | Pauses you would notice | few |
| First flight | The same flight while everything is still loading | no goal, reported apart |

"7B/7C as it was" is the version you already tried. If it misses a goal by itself, the results say so on a separate line. The showcase is allowed to go over.

**Matched** gives every look the same size and quality, so the looks can be compared fairly. **As I use it** uses your own screen and lets Automatic lower the quality when it needs to. The results list each time it did. **Matched, Lighter quality** is optional and shows what the Lighter setting saves.

"First flight" reloads the area from the browser's own storage. It is not a first visit over the internet. "First page load" is the time from opening the page to the first picture.

## For whoever runs the automatic tests
`bash tests/round7d/all.sh` runs everything here plus the older suite. It writes one log per test and a table of PASS, FAIL, TIMEOUT and UNRUN. Pictures and film are skipped unless asked for: `SKIP= bash tests/round7d/all.sh`. To run only some: `bash tests/round7d/all.sh . /tmp/logs swap leaks`.

| Script | Checks |
|---|---|
| `path.py` | The flight is smooth and ends exactly at the sidewalk camera |
| `compare.py` | The button above finishes, reports everything and puts settings back |
| `swap.py` | Five replace and undo cycles on a showcase house and at 1322 H Street NE |
| `thresholds.py` | Late pops, flip-flopping and wrong end states at loading distances |
| `leaks.py` | Four repeated tours, and layers switched off again |
| `idle.py` | No drawing while still or in a hidden tab |
| `planning.py` | The 173 planning results in each look |
| `stills.py`, `video.py` | Matched pictures and the side-by-side film |

They need Python 3 with `playwright`, `numpy` and `opencv-python`, plus Node and ffmpeg. They draw in software on a computer without a graphics card, so **no time they print says anything about a Mac**.
