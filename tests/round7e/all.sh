#!/bin/bash
# Every Round 7E test, one after another, with a log for each and a table at the end. The older suites are in tests/round7d/all.sh.
#   bash tests/round7e/all.sh [project folder] [log folder] [names to run...]     for example:  all.sh . /tmp/logs swap leaks
# LOCK=/path/to/lock.sh runs each browser test through a lock. LIMIT=seconds stops any one test (default 1500). REF7D=folder is an untouched
# Round 7D copy; without it "off" is listed as UNRUN. SKIP="cams" leaves tests out. Those are UNRUN, never passed.
cd "$(dirname "$0")/../.." || exit 2; HERE=$PWD; ROOT=$(cd "${1:-.}" && pwd); LOG=${2:-$HERE/tests/out/round7e/logs}; shift 2 2>/dev/null || shift $#; ONLY=" $* "; mkdir -p "$LOG"; LOG=$(cd "$LOG" && pwd); export PYTHONDONTWRITEBYTECODE=1
LIMIT=${LIMIT:-1500}; SKIP=" ${SKIP-cams} "; T="$LOG/summary.txt"; bad=0; D=$HERE/tests/round7e; O=$HERE/tests/round7d; touch "$T"
row() { sed -i.bak "/^$1 /d" "$T"; rm -f "$T.bak"; printf '%-14s %-8s %6s  %s\n' "$@" >> "$T"; tail -1 "$T"; }
run() { local n=$1 r s t=$SECONDS TRY=${TRY:-0}; shift; if [[ "$ONLY" != "  " && "$ONLY" != *" $n "* ]]; then grep -q "^$n " "$T" || row "$n" UNRUN - "not asked for"; return; fi
  [[ "$ONLY" == "  " && "$SKIP" == *" $n "* ]] && { row "$n" UNRUN - skipped; return; }
  echo "== $n"; $LOCK timeout "$LIMIT" "$@" > "$LOG/$n.log" 2>&1; r=$?; s=PASS; [ $r -ne 0 ] && { s=FAIL; bad=1; }; [ $r -eq 124 ] && s=TIMEOUT; [ $r -eq 137 ] && s=KILLED
  # a page the system stopped for lack of memory tested nothing: try again, up to twice
  if grep -q "Target crashed\|Target page, context or browser has been closed" "$LOG/$n.log"; then if (( TRY < 2 )); then TRY=$((TRY+1)); run "$n" "$@"; return; fi; s=CRASHED; fi
  row "$n" $s $((SECONDS-t))s "$(grep -E '^FAIL|FAILED|Error' "$LOG/$n.log" | head -2 | cut -c1-170 | tr '\n' ' ')"; }
if [ -n "$REF7D" ]; then run off python3 "$D/off.py" "$ROOT" --ref "$REF7D" --out "$LOG/off"; else row off UNRUN - "needs REF7D"; fi
for t in swap toggles walk leaks handover counts; do run $t python3 "$D/$t.py" "$ROOT" --out "$LOG/$t"; done
run counts_light python3 "$D/counts.py" "$ROOT" --light 1 --out "$LOG/counts"
run idle python3 "$O/idle.py" "$ROOT" --modes street,full
run planning python3 "$O/planning.py" "$ROOT" --modes street,full
run depth python3 "$ROOT/tests/depth.py" "$LOG/depth"
run cams python3 "$D/cams.py" "$ROOT" --out "$LOG/cams"
echo; echo "Results for $ROOT"; cat "$T"; exit $bad
