> **Out of date.** Written before the move to GitHub. For publishing and going back, see `docs/GITHUB.md`. For licenses, see `docs/DATA_AND_LICENSES.md`.

# Release notes for Simple 5

Nothing here has been published. The live map was still Round 7F, version `1798313260-a05b`, visible only to its owner, when this was packed.

## What to publish
The `site` folder, as it is. It opens in Simple. The Advanced button, or `#advanced` at the end of the address, opens Advanced. A person who left the page open in Advanced may come back to Advanced.

`release/changed-files.txt` lists the only files that differ from the live map: 12 changed and 8 new. Publishing those over the live version gives this version exactly.

| Host limit | This site |
|---|---|
| 512 files in a version (the project keeps 40 free, so 472) | 472 |
| 32 MiB in one file | largest 3.7 MB |
| 256 files or 64 MiB in one upload | 20 files, 8 MB |

## Going back to 7F
`release/rollback-7F` holds the exact 7F copies of the 12 changed files. Their checksums, and those of the other 452 files, were compared with the live map's own list on December 27, 2026: all 464 match.
1. Easiest: in the live map's version history, restore `1798313260-a05b`.
2. Or publish the 12 files in `release/rollback-7F` over it and remove the 8 files listed as new.
3. Or run `python3 release/make-7F.py some-new-folder` to build the whole 7F site on this computer. It checks every file.

## Open before a public release
1. **Transit data.** `site/simple/transit.json` comes from the supplied November 2025 planning file. Its owner and terms are not recorded, and the network is a best-fit rebuild. Someone who knows where it came from must confirm it can be reused, or the station and corridor lists must be rebuilt from sources with known terms. WMATA's own terms (developer.wmata.com/license, read December 27, 2026) allow redistribution inside an application, but bar its trademarks and any suggestion of endorsement, and limit handing the data on separately. They have not been shown to cover this file.
2. **Speed on the M1** in a wide window. Run the one check first.
3. **DC layers.** The project's notes still say to confirm each layer's own license. The 2025 orthophoto's item page states none.
4. **No license on the project's own code.** The owner should choose one before sharing the code.
5. **Sharing.** The live map is private to its owner. Publishing a version does not change that.

Known and accepted for now: 67 District lots that the draft plan flags as park are undecided, and 20 of them can still get a building. Some reservation-only lots may be over-protected.
