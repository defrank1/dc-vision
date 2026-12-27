#!/bin/bash
# Every Round 7D test and the older suite, one after another, with a log for each and a table at the end.
#   bash tests/round7d/all.sh [project folder] [log folder] [names to run...]     for example:  all.sh . /tmp/logs swap leaks
# LOCK=/path/to/lock.sh runs each browser test through a lock. LIMIT=seconds stops any one test (default 1500). REF=folder is a 7B/7C or 6.1 copy.
# SKIP="video stills" leaves tests out. They are listed as UNRUN, never as passed.
cd "$(dirname "$0")/../.." || exit 2; HERE=$PWD; ROOT=$(cd "${1:-.}" && pwd); LOG=${2:-$HERE/tests/out/round7d/logs}; shift 2 2>/dev/null || shift $#; ONLY=" $* "; mkdir -p "$LOG"; LOG=$(cd "$LOG" && pwd); export PYTHONDONTWRITEBYTECODE=1
LIMIT=${LIMIT:-1500}; SKIP=" ${SKIP-video stills} "; T="$LOG/summary.txt"; [ "$ONLY" = "  " ] && : > "$T"; bad=0; D=$HERE/tests/round7d
run() { local n=$1 s r t=$SECONDS; shift; if [[ "$ONLY" != "  " && "$ONLY" != *" $n "* ]]; then [[ -f "$T" ]] && grep -q "^$n " "$T" || printf '%-12s %-8s %s\n' "$n" UNRUN "not asked for" >> "$T"; return; fi
  sed -i.bak "/^$n /d" "$T" 2>/dev/null; rm -f "$T.bak"
  if [[ "$ONLY" == "  " && "$SKIP" == *" $n "* ]]; then printf '%-12s %-8s %s\n' "$n" UNRUN "skipped" >> "$T"; return; fi
  if ! command -v "$1" >/dev/null; then printf '%-12s %-8s %s\n' "$n" UNRUN "$1 is not installed" >> "$T"; return; fi
  if [[ "$1" == node && ! -d "$ROOT/node_modules/clipper-lib" ]]; then printf '%-12s %-8s %s\n' "$n" UNRUN "needs: npm install" >> "$T"; tail -1 "$T"; return; fi
  echo "== $n"; (cd "$ROOT" && $L timeout "$LIMIT" "$@") > "$LOG/$n.log" 2>&1; r=$?; s=PASS; [ $r -ne 0 ] && { s=FAIL; bad=1; }; [ $r -eq 124 ] && s=TIMEOUT
  printf '%-12s %-8s %4ss  %s\n' "$n" $s $((SECONDS-t)) "$(grep -E '^FAIL|FAILED|rror' "$LOG/$n.log" | head -2 | cut -c1-150 | tr '\n' ' ')" >> "$T"; tail -1 "$T"; }
touch "$T"; L=; run zoning node tests/zoning.test.js; run modules node tests/modules.test.js; run frontages node tests/frontages.test.js; L=$LOCK
for t in scenarios settings smoke; do run $t python3 tests/$t.py; done; run places python3 tests/places.py "$LOG/places"; run look python3 tests/look.py $REF
# planning.py, not numbers.py: a file called numbers.py would hide the one Python itself needs
run planning python3 "$D/planning.py" "$ROOT" ${REF:+--ref "$REF"}
for t in path compare swap thresholds leaks idle stills video; do run $t python3 "$D/$t.py" "$ROOT" --out "$LOG/$t"; done
echo; echo "Results for $ROOT"; cat "$T"; exit $bad
