// The zoning you chose for each lot, kept apart from what a scenario builds there.
// Scenarios read these choices and never change them.
(function (root) {
  'use strict';
  function make() {
    let id = 0; const all = new Map(), at = new Map();
    function clear(keys) { for (const k of keys) { const p = at.get(k); if (!p) continue; p.lots.delete(k); p.looks.delete(k); p.picks.delete(k); at.delete(k); if (!p.lots.size) all.delete(p.id); } }
    // One call per action: every lot in it is weighed together, as in an area rezoning.
    function assign(keys, zone, more = {}) {
      const looks = new Map(), picks = new Set(); for (const k of keys) { const p = at.get(k); if (p && p.looks.has(k)) looks.set(k, p.looks.get(k)); }
      clear(keys); const p = { id: ++id, zone, area: keys.length > 1, lots: new Set(keys), looks, picks, skipped: null, ...more }; all.set(p.id, p); for (const k of keys) at.set(k, p); return p;
    }
    return {
      assign, clear, of: k => at.get(k), list: () => [...all.values()], get size() { return at.size; },
      look(keys, style, col) { for (const k of keys) { const p = at.get(k); if (p) p.looks.set(k, { style, col }); } },
      pick(keys) { for (const k of keys) { const p = at.get(k); if (p) p.picks.add(k); } },
      snapshot: () => [...all.values()].map(p => ({ zone: p.zone, area: p.area, lots: [...p.lots], looks: [...p.looks], picks: [...p.picks], site: p.site })),
      restore(list) { all.clear(); at.clear(); for (const s of list || []) { const p = assign(s.lots, s.zone, { area: s.area, site: s.site }); p.looks = new Map(s.looks); p.picks = new Set(s.picks); } }
    };
  }
  root.Plans = { make };
  if (typeof module !== 'undefined') module.exports = root.Plans;
})(typeof window === 'undefined' ? globalThis : window);
