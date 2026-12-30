// Where the study buildings stand. Lot lines are the District's, as the map holds them (EPSG:26985).
(root => { const RH = root.RH, S = RH.specs, D3 = 9.6;
  // Version A: one wide rowhouse. 324 G St SE, 24.9 ft wide. Two brick floors at the height of the row, a third in the roof.
  const A = RH.oA = { pal: 'ember', b: .32, f: 2.95, up: 2, top: 'mansard', wh: 1.95, sy: .58, doors: [{ x: .62, w: 1.12, no: 324, hood: 1, wood: 1, bells: 1, id: 41 }], cols: [{ x: .68, w: 1.0, skip: [0] }, { x: 2.32, w: .92 }], bays: [{ x: 3.72, w: 3.55, s: .62, pj: .92 }], dorm: [[.72, .95], [2.34, .95], [4.8, 1.4]], pipes: [] };
  S.A = { hood: 'victorian', host: 5700675, lots: [5700675], o: [399899.2, 134840.8], t: [1, 0], n: [0, 1], w: 7.6, depth: 30.5, b: [{ u: 0, w: 7.6, v: 0, d: 18.3, n: 3, H: 9.6, homes: 6, o: A }] };
  // Version B: two rowhouses wide. 415 and 417 1st St SE, two houses of 1961, 40.7 ft together. Two real doors: one home's own, and the one the other five share.
  const h = 6.2, half = (x, no, shared) => ({ door: { x: x + .55, w: 1.12, no, bells: shared, id: shared ? 42 : 43 }, col: { x: x + .61, w: 1.0, skip: [0] }, bay: { x: x + 2.4, w: 3.35, s: .58, pj: .9 } }), L = half(0, 417, 0), Q = half(h, 415, 1);
  const B = RH.oB = { pal: 'russet', b: .68, f: 2.98, up: 3, top: 'cornice', wh: 1.98, sy: .6, tr: [.3], over: 1, doors: [Q.door, L.door], cols: [L.col, Q.col], bays: [L.bay, Q.bay], pipes: [h] };
  S.B = { hood: 'victorian', host: 5802423, lots: [5802423, 5801514], o: [399472.3, 135176.3], t: [0, 1], n: [-1, 0], w: 12.4, depth: 28, b: [{ u: 0, w: 12.4, v: 0, d: 15.4, n: 3, H: 10.2, homes: 6, o: B }] };
})(window);
