// The block idea: four of the houses on the east side of the 5300 block of 32nd St NW, replaced by four rowhouses and two rowhouse-like sixplexes.
// An illustration only. u runs south along the lot line from the north corner of 5355, v goes into the lots. Existing fronts stand 7 to 10 m back; these stand 8.6 m back.
(root => { const { RH } = root, S = RH.specs, o0 = [394457.4, 143635.3], t = [-.3287, -.9444], n = [.9444, -.3287], P = (u, v) => [o0[0] + t[0] * u + n[0] * v, o0[1] + t[1] * u + n[1] * v], V = 8.6;
  const base = { b: .5, f: 2.9, up: 2, top: 'mansard', wh: 1.85, sy: .62 };
  const row = (no, x, w, o) => ({ ...base, doors: [{ x, w: 1.02, no, id: 40 + no % 9, ...(o.door || {}) }], ...o });
  const O = {
    R1: row(5349, .5, 5.04, { pal: 'wheat', cols: [{ x: .53, w: .95, skip: [0] }], bays: [{ x: 1.95, w: 2.75, s: .5, pj: .85 }], dorm: [[.62, .92], [2.72, 1.3]] }),
    R2: row(5347, .5, 5.04, { pal: 'umber', cols: [{ x: .53, w: .95, skip: [0] }, { x: 2.12, w: .95 }, { x: 3.55, w: .95 }], bays: [], dorm: [[.8, .95], [3.2, .95]], door: { hood: 1 } }),
    B: { ...base, pal: 'cherry', tr: [.3], doors: [{ x: 6.35, w: 1.12, no: 5343, bells: 1, id: 42 }, { x: .5, w: 1.05, no: 5345, id: 43 }], cols: [{ x: .53, w: 1, skip: [0] }, { x: 6.41, w: 1, skip: [0] }], bays: [{ x: 2.2, w: 3.3, s: .58, pj: .9 }, { x: 8.2, w: 3.3, s: .58, pj: .9 }], dorm: [[.62, .95], [3.15, 1.4], [6.45, .95], [9.15, 1.4]], pipes: [5.95] },
    A: { ...base, pal: 'russet', up: 3, top: 'cornice', wh: 1.9, doors: [{ x: .6, w: 1.12, no: 5359, hood: 1, bells: 1, id: 41 }], cols: [{ x: .66, w: 1, skip: [0] }, { x: 2.3, w: .92 }], bays: [{ x: 3.7, w: 3.5, s: .62, pj: .92 }] },
    R3: row(5357, 3.93, 5.5, { pal: 'lime', cols: [{ x: 3.96, w: .95, skip: [0] }, { x: .6, w: .95 }, { x: 2.15, w: .95 }], bays: [], dorm: [[.8, .95], [3.65, .95]], door: { hood: 1 } }),
    R4: row(5355, .55, 5.5, { pal: 'ash', cols: [{ x: .58, w: .95, skip: [0] }], bays: [{ x: 2.1, w: 3.0, s: .54, pj: .85 }], dorm: [[.66, .92], [2.95, 1.3]], door: { wood: 1 } })
  };
  const site = (host, u0, u1, L) => ({ hood: 'lawn-detached', host, lots: [host], o: P(u0, 0), t, n, w: u1 - u0, depth: 38, ring: [P(u0, 0), P(u0, 38), P(u1, 38), P(u1, 0)].reverse(), codes: [0, 0, 0, 60], b: L.map(([u, w, d, homes, o, gl, gr, H]) => ({ u: u - u0, w, v: V, d, n: 3, H: H || 9.6, homes, o, gl, gr })) });
  S.N1 = site(1401748, -12.17, -1.6, [[-9.2, 7.6, 17.5, 6, O.A, 1, 0, 9.8]]);
  S.N2 = site(1400477, -1.6, 12.17, [[-1.6, 5.5, 12.5, 1, O.R3, 0, 0], [3.9, 5.5, 12.5, 1, O.R4, 0, 1]]);
  S.S1 = site(1400594, 24.34, 35.62, [[25.54, 5.04, 13, 1, O.R1, 1, 0], [30.58, 5.04, 13, 1, O.R2, 0, 0]]);
  S.S2 = site(1400465, 35.62, 48.7, [[35.62, 11.9, 15.5, 6, O.B, 0, 1]]);
  RH.block = ['N1', 'N2', 'S1', 'S2'];
})(window);
