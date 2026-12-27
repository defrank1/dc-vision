# Performance baseline, Round 6.1

Recorded December 24, 2026 at 1920 x 1080, daytime, every quality setting on, a fresh page for each camera. Raw numbers: `baseline.csv` and `baseline.json`. The ten cameras are fixed in `site/app.js` (`VIEWS`) and are also in the map under **Visual settings (development)**.

| Camera | Triangles, main | Draw calls | Triangles, shadows | Buildings loaded | In full detail | Trees | Shapes, MB | Images, MB | Page memory, MB | Test frame, s |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| Eastern Market, from above | 3.96 M | 78 | 6.94 M | 35,845 | 1,002 | 2,840 | 210 | 364 | 587 | 4.9 |
| Eastern Market, 8th Street SE | 2.76 M | 51 | 3.78 M | 35,845 | 480 | 835 | 171 | 364 | 475 | 3.7 |
| Dupont Circle, from above | 3.74 M | 51 | 5.15 M | 33,753 | 177 | 3,150 | 183 | 364 | 392 | 4.7 |
| Dupont Circle, Q Street NW | 1.95 M | 48 | 3.27 M | 40,485 | 161 | 572 | 196 | 388 | 555 | 4.3 |
| Navy Yard, from above | 3.33 M | 47 | 5.21 M | 35,980 | 326 | 3,150 | 144 | 389 | 285 | 3.8 |
| Navy Yard, Van Street SE | 1.53 M | 33 | 1.61 M | 28,670 | 94 | 266 | 115 | 376 | 461 | 2.6 |
| Downtown, from above | 3.46 M | 32 | 5.55 M | 39,405 | 0 | 3,150 | 170 | 357 | 584 | 6.2 |
| Downtown, H Street NW | 1.64 M | 29 | 1.53 M | 30,799 | 0 | 338 | 146 | 333 | 373 | 1.9 |
| Petworth, from above | 3.73 M | 72 | 7.10 M | 52,908 | 607 | 2,372 | 239 | 388 | 681 | 4.1 |
| Petworth, 7th Street NW | 2.52 M | 51 | 4.77 M | 52,908 | 378 | 683 | 221 | 388 | 663 | 3.4 |

## What the numbers mean
- **Counts are reliable.** They describe the scene itself and don't depend on the computer.
- **Speed is not.** This environment has no graphics card. It draws in software on two processor cores (Vulkan 1.4.354 (llvmpipe (LLVM 20.1.2 256 bits) (0x00000000))), so "test frame" only compares one view with another here. It says nothing about frames per second on a real computer.
- **Triangles** are everything sent to the graphics card, including buildings outside the picture and the hidden plain version of each detailed building. The visible count is lower.
- **Shadows** are a second and third pass over the same shapes. They are redrawn when the view moves about 12% of the shadow area, not every frame.
- **Memory** for shapes and images is an estimate from their sizes, not a reading from the graphics card. Page memory is what Chrome reports for scripts.

## What stands out
1. **Shadows cost more than the picture.** In nine of the ten views the shadow passes send more triangles than the main view.
2. **Everything loaded is drawn.** Tiles are submitted whole, and only by distance, so about 30,000 to 50,000 buildings are sent even at street level.
3. **Aerials hit the tree limit.** The three views that show 3,150 trees are at the cap (150 near, 3,000 far). Trees beyond that are missing.
4. **Images take the most memory**, about 330 to 390 MB. The one-meter aerial photo tiles and the 4096 x 4096 shadow map are the main users.

## Measuring on your computer
Open the map, then **Visual settings (development)** at the bottom of the panel. Choose a camera, wait a few seconds for it to finish loading, and press **Measure**. It reports milliseconds per frame, the counts above and the name of your graphics card. That is the number that decides how much more detail the map can carry.

To repeat this table: `python3 tests/baseline.py OUT_FOLDER`
