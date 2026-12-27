# Round 7F: how the street marking work fits together
Client brief: /mnt/user-data/uploads/747ba368-Rezone-DC-7F.txt. Frozen test streets: /home/claude/r7f-sites.md. Base: Round 7E (tag base7f).
Everything about markings is worked out OFFLINE and shipped as one compact file. The browser only turns finished lines into triangles.

    A  records  tools/marks_records.py  -> build/marks/records.json   road segments, attributes, points (EPSG:26985)
    E  aerial   tools/marks_aerial.py   -> build/marks/aerial.json    what paint the 2025 aerial shows, per segment and per crossing
    B  rules    tools/marks_build.js    -> site/street/marks.bin      finished marks per tile, with evidence codes
    B  drawing  site/street/marks.js    (layer 'marks'), and the crosswalk part of near.js ground()/gmat
Raw downloads go to /home/claude/r7f/cache-<letter>/ (never into the repo or the site). build/ is not shipped.

## records.json (A)  { made, sources:[{name,url,edited,fields,count,terms}], seg:[...], pts:[...], xw:[...] }
seg: { id, st (street name), xy:[[x,y],...] full polyline in the direction the record is digitized, from, to, cls, oneway: 0 two-way | 1 with xy | -1 against xy | null unknown,
 lanes:{f,b,c} travel lanes with xy, against xy, center turn (null = unknown), park:{l,r} parking lane 0|1|null, parkw:{l,r}, lanew:{f,b}, width (recorded curb to curb),
 bike:{l:null|{t:'lane'|'buffered'|'protected'|'contra'|'shared', two:0|1, w, buf}, r:...}, bus:{l:null|{t,hours},r}, median:{t,w}, turn:{...}, date, src:[source numbers], raw:{...only fields that mattered} }
 **l and r are ALWAYS left and right of xy as digitized.** f = with xy, travels on the r side in a two-way street.
pts: [x,y,kind,active,date,src] marking points. xw: crosswalk facts per mapped polygon if any record gives a type.
Commit a FIRST version with id, st, xy, oneway, lanes within 20 minutes, because E and B need ids and geometry. Ids must stay stable afterwards.
## aerial.json (E)  { made, flown, method, seg:{ id:{ center:{seen:0..1, kind:'yellow2'|'yellow1'|'white'|'none', off (metres right of xy), dash:0|1}, lines:[{off,color,dash,seen,w}], green, red, usable: share of length not hidden by trees or shadow } }, x:{ "tile|index": {kind:'ladder'|'bars'|'lines'|'none'|'brick', seen, usable} } }
off is metres to the RIGHT of xy. "seen" is the share of usable length where the line was found. Hidden is not absent: say usable.
## marks.bin (B)  TPK1 pack like site/street/street.bin, one gzip JSON per tile. B defines the inside and documents it in docs/round-07f/marks.md.
## Evidence words: observed (aerial or a marking record at that place), recorded (an attribute says so, not seen), inferred (rule), omitted (with reason). Kept per mark type.
## House rules: as in /home/claude/r7e/BRIEF2.md (rules only, own worktree and scratch, no zoning.js or plans.js edits, no keys, no Google, no publishing), except paths are under /home/claude/r7f, the lock is /home/claude/r7f/lock.sh and renders are ONE at a time for everybody: keep each under 3 minutes, 800x500, several views per browser session. The lead is testing and releasing Round 7E during the first hour, so avoid rendering until then if you can. Commit often. Client-facing wording is plain English.
Files nobody else edits: A tools/marks_records.py. E tools/marks_aerial.py. B tools/marks_build.js, street/marks.js, near.js ground()+gmat. C buildings.js, facade.js, yard.js (proposal parts), street.js proposals(). Lead: app.js, index.html, stage.js, close-panel.js, compare.js, tests/round7f, docs.
The site folder has 462 files after the lead drops the eight test roof pictures; the guard is 472. 7F may add at most 3.
