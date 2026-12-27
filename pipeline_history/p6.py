import sys; sys.path.insert(0,'blk'); from ed import ed
ed('study/materials.js',("o=o/(1.+.42*hot);","o=o/(1.+.72*hot);"))
ed('study/things.js',("if (L < .05) continue; for (const s of [edge(B, p, q)])","if (L < .05 || g.alley.some(r => near2(r[0], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2))) continue; for (const s of [edge(B, p, q)])"),
 ("  function ground(B, D) {","  const near2 = (r, x, y) => { for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, dx = r[j] - r[i], dy = r[j + 1] - r[i + 1], l = dx * dx + dy * dy; if (l < 4) continue; const t = Math.max(0, Math.min(1, ((x - r[i]) * dx + (y - r[i + 1]) * dy) / l)); if (Math.hypot(r[i] + dx * t - x, r[i + 1] + dy * t - y) < .45) return true; } return false; };\n  function ground(B, D) {"))
