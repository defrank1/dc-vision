# Rezone DC · Visual edition 01

The citywide map and Capitol Hill study run locally. The original handoff is unchanged in its own archive. Nothing needs to be published.

## Open the project

1. Extract the full Visual Edition ZIP. Open the folder named `rezone-dc-handoff`.
2. On a Mac with Python 3 installed, try **Start on Mac.command**. You can also open Terminal in that folder and run **`python3 start.py`**. On Windows, use `py start.py`.
3. If the browser doesn’t open, visit [the local start page](http://127.0.0.1:8123/). Use a recent browser with WebGL 2 and hardware acceleration. Keep the Terminal window open while exploring. Press Control-C there to stop the server.

The browser app needs no npm install, Python packages or third-party service. If port 8123 is busy, try `PORT=8124 python3 start.py` on macOS. Saved observations follow the exact browser, hostname and port. Export them before switching.

## Three things to try

- **Into the alley** opens the Capitol Hill study. Choose **Play story**. The camera moves down 12th Street, approaches Adolf Cluss Court, holds its position through the change, then shows both proposed frontages. **Exit story** or Escape restores the previous view. Try Evening too. Use **Save view** for a clean PNG.
- **Open the sandbox** and look up **330 12th Street SE**. Choose **Stand on street**, allow detail to load, then try a sixplex. Save a still before and after. **Clear sightline** temporarily hides obstructing trees in street view. Uncheck it to inspect the fuller canopy. If the map slows down, try switching off Trees. Fine detail can switch off automatically on slow hardware.
- **Facades** on the map opens the notebook for the selected lot. Open a local street photo, select a feature and click an evenly lit patch. Use the swatch to correct for lighting. Check only the details you can identify, add a source and date, then save. Reload the map and study. These edits apply to supported existing houses at matching addresses. **Export JSON** saves a portable copy. The photo itself stays in the browser during the session.

## What you’re looking at

The 3D model is illustrative. Most existing facades still come from rules. No new street observations are bundled. New buildings, landscaping, furniture and room details represent design choices. The sandbox uses simpler rendering than the single-block study. Neither view is a photographic reconstruction.

The full edition is self-contained for browsing. The smaller Claude Update archive requires the original full project. See [CLAUDE-HANDOFF.md](docs/older/CLAUDE-HANDOFF.md) for file changes, tests and optional movie rendering.
