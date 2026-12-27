{
const $ = i => document.getElementById(i), T = THREE, Q = Zoning, FT = Q.FT, SF = Q.SF;
const nf = n => Math.round(n).toLocaleString('en-US'), small = matchMedia('(max-width:760px)').matches || navigator.maxTouchPoints > 1 && innerWidth < 1100;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let city, X0, Y0, TS, dirty = true;
const redraw = () => { dirty = true; };

// ---------- renderer and shared shader ----------
const cv = $('c'); let ren;
try { ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('loadt').textContent = 'This map needs WebGL, which is turned off or missing in this browser.'; $('loadp').hidden = true; throw e; }
ren.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 1, 40000);
const U = { night: { value: 0 }, zc: { value: 0 }, sky: { value: new T.Color('#c5d6e0') }, fogD: { value: 5000 }, mark: { value: 0 } }; Near.init(U);
const FOG = `float fog=1.-exp(-pow(length(cameraPosition-vW)/fogD,2.));gl_FragColor=vec4(mix(c,sky,clamp(fog,0.,1.)),1.);`;
const bmat = (floor, ground, photo) => new T.ShaderMaterial({
  extensions: { derivatives: true }, side: T.DoubleSide,
  uniforms: { night: U.night, zc: U.zc, sky: U.sky, fogD: U.fogD, map: { value: photo || null }, hasMap: { value: photo ? 1 : 0 }, fl: { value: floor }, gr: { value: ground }, ...Near.uniforms(U) },
  vertexShader: `attribute vec4 col;attribute vec3 zcol;attribute float along;varying vec3 vP,vW,vC,vZ;varying float vH,vU;
    void main(){vP=position;vU=along;vC=col.rgb;vZ=zcol;vH=col.a*255.;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `precision highp float;uniform float night,zc,fogD,fl,gr,hasMap;uniform vec3 sky;uniform sampler2D map;varying vec3 vP,vW,vC,vZ;varying float vH,vU;${Near.GL}
    float hash(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
    void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));n*=sign(dot(n,cameraPosition-vW));vec3 c;float glow=0.;
      if(vU<-.5){c=vC*1.02;if(hasMap>.5&&vP.x>0.&&vP.x<1500.&&vP.z<0.&&vP.z>-1500.){vec2 q=vec2(vP.x,-vP.z)/1500.0;vec3 t=texture2D(map,q).rgb;c=t*1.05+.02;if(fine>.5){float D=distance(cameraPosition,vW),l=dot(texture2D(map,q,4.5).rgb,vec3(.3,.6,.1));vec3 rf=mix(vec3(.45,.45,.45),vec3(.82,.81,.78),smoothstep(.3,.75,l))*(.985+.03*hash(floor(vP.xz*.8)));rf*=1.-.12*step(.94,fract(vP.x*.3))*(1.-smoothstep(.05,.3,fwidth(vP.x)));c=mix(rf,c,smoothstep(350.,1100.,D)*.85);}}c=mix(c,vZ,zc*.72);c=litC(c,vec3(0.,1.,0.),vW,0.);}
      else{float u=vU/2.7,y=vP.y-gr,v=y<0.?vP.y/gr-1.:y/fl;vec2 g=vec2(fract(u),fract(v)),id=vec2(floor(u),floor(v));
        float w=max(fwidth(u),fwidth(v)),a=min(.12,w);float m=smoothstep(.24-a,.24+a,g.x)*(1.-smoothstep(.76-a,.76+a,g.x))*smoothstep(.24-a,.24+a,g.y)*(1.-smoothstep(.8-a,.8+a,g.y));
        m*=step(vP.y,vH*.25-.9)*step(5.,vH*.25+1.5);float fade=clamp(1.4-w*1.6,0.,1.);m=mix(.22,m,fade);
        vec3 e=normalize(cameraPosition-vW);float nr=1.-smoothstep(.02,.09,w);vec3 wl=vC;
        if(vC.r-vC.b>.1){vec2 q=vec2(vU/.22+mod(floor(vP.y/.075),2.)*.5,vP.y/.075);float bf=1.-smoothstep(.02,.07,max(fwidth(vU),fwidth(vP.y)));wl*=1.+(hash(floor(q))-.5)*.18*bf;wl=mix(wl,wl*.65+.28,max(step(.9,fract(q.x))*.7,step(.84,fract(q.y)))*.35*bf);}
        vec2 gq=(g-vec2(.24,.24))/vec2(.52,.56);float fr=nr*max(max(step(gq.x,.07),step(.93,gq.x)),max(max(step(gq.y,.05),step(.95,gq.y)),step(abs(gq.y-.5),.025)));vec3 rf=reflect(-e,n);float Fq=pow(1.-max(dot(n,e),0.),3.);
        vec3 gls=mix(vec3(.17,.215,.25),mix(vec3(.55,.58,.58),sky,smoothstep(-.05,.35,rf.y)),.2+.55*Fq);gls=mix(gls,vec3(.8,.79,.75),fr*.8);float has=step(vP.y,vH*.25-.9)*step(5.,vH*.25+1.5);wl*=1.-.3*nr*has*step(g.x,.77)*step(.23,g.x)*step(g.y,.24)*step(.2,g.y);wl*=1.+.22*nr*has*step(g.x,.8)*step(.2,g.x)*step(.8,g.y)*step(g.y,.86);
        c=mix(wl,gls,m*mix(.78,1.,nr));c*=1.-.14*step(vH*.25-.45,vP.y);c*=1.+.14*step(vH*.25-1.1,vP.y)*step(vP.y,vH*.25-.8);c=mix(c,vZ,zc*.5);
        float lit=step(.56,hash(id+floor(vH*3.)));glow=mix(.12,lit,fade)*m*night;
        c=mix(litC(c,n,vW,0.),c*(.7+.3*skyAt(vW,n)),m*nr*.8);}
      c=mix(c,c*vec3(.13,.16,.26),night);c+=vec3(1.,.76,.42)*glow*.9;${FOG}}`
});
const gmat = (photo, flat) => new T.ShaderMaterial({
  uniforms: { night: U.night, sky: U.sky, fogD: U.fogD, map: { value: photo || null }, flat_: { value: new T.Color(flat || '#fff') }, hasMap: { value: photo ? 1 : 0 }, nr: { value: 0 }, ...Near.uniforms(U) },
  vertexShader: `varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `precision highp float;uniform float night,fogD,hasMap;uniform vec3 sky,flat_;uniform float nr;uniform sampler2D map;varying vec2 vU;varying vec3 vW;${Near.GL}
    float h2(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
    void main(){vec3 c=hasMap>.5?texture2D(map,vU).rgb*1.04+.03:flat_;if(hasMap>.5&&min(c.r,min(c.g,c.b))>.97)c=vec3(.66,.69,.64);if(nr>.5){float D=distance(cameraPosition,vW),l=dot(c,vec3(.3,.6,.1));vec2 p=vW.xz;vec3 g=vec3(.54,.60,.42)*(.74+.5*l)*(.86+.28*ns(p*.5)*ns(p*.09+7.)+.12*ns(p*4.));g=mix(g,vec3(.52,.47,.38),.35*smoothstep(.55,.8,ns(p*.13+3.)));c=mix(g,c,smoothstep(500.,1500.,D)*.8);}c=litC(c,vec3(0.,1.,0.),vW,0.);c=mix(c,c*vec3(.13,.16,.26),night);${FOG}}`
});
const hex = h => { const c = new T.Color(h); return [c.r * 255 | 0, c.g * 255 | 0, c.b * 255 | 0]; };
const WALL = [['#bd8d7a', '#ab7a69', '#c79b86', '#b38571', '#a67f72'], ['#d9d6cb', '#c3cbd0', '#e3dfd2', '#b9c0b4'], ['#ddd0b8', '#e4dcc8', '#cfc0a6'], ['#c9c1b0', '#b9b2a4'], ['#b7b4ad', '#a9a7a2'], ['#8fa3b0', '#9db0ba'], ['#a7adb1'], ['#c2b6a4', '#b5a897', '#cbc3b5', '#a98872']].map(a => a.map(hex));
const zoneColor = n => { const z = Q.lookup(n); if (!z) return n === 'UNZONED' ? '#b9c4b0' : '#5fa8a0';
  if (z.g === 'House and rowhouse') return z.eq < .5 ? '#fff3b0' : z.eq < .7 ? '#ffe27a' : '#f7c948';
  if (z.g === 'Apartment') return z.h <= 40 ? '#f6b26b' : z.h <= 50 ? '#ec9240' : z.h <= 60 ? '#d97522' : '#b85c12';
  if (z.g === 'Mixed use') return z.h <= 50 ? '#f49cab' : z.h <= 75 ? '#e5627a' : '#c02f55';
  return z.g === 'Downtown' ? '#8a5bb5' : '#8d9bb0'; };

// ---------- geometry ----------
// Adds a prism to a builder. rings in scene x,z (meters); first ring is the outline.
function builder() { return { p: [], c: [], z: [], u: [], i: [], n: 0 }; }
function prism(B, rings, h, col, zc, y0 = 0) {
  const s = B.i.length, H4 = Math.min(255, Math.round(h * 4));
  const V = rings.map(r => r.map(p => new T.Vector2(p[0], p[1])));
  // Each wall gets its own corners so windows can be spaced along it, centered in whole bays.
  for (const r of rings) for (let k = 0, m = r.length; k < m; k++) { const p = r[k], q = r[(k + 1) % m], a = B.n, L = Math.hypot(q[0] - p[0], q[1] - p[1]), w = L < 2 ? 0 : Math.max(1, Math.round(L / 2.7)) * 2.7; B.p.push(p[0], y0, p[1], p[0], h, p[1], q[0], y0, q[1], q[0], h, q[1]); B.u.push(0, 0, w, w); for (let j = 0; j < 4; j++) { B.c.push(col[0], col[1], col[2], H4); B.z.push(zc[0], zc[1], zc[2]); } B.i.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); B.n += 4; }
  const b = B.n; for (const r of rings) for (const p of r) { B.p.push(p[0], h, p[1]); B.c.push(col[0], col[1], col[2], H4); B.z.push(...zc); B.u.push(-1); B.n++; }
  let F = []; try { F = T.ShapeUtils.triangulateShape(V[0], V.slice(1)); } catch (e) { /* a broken outline keeps its walls */ }
  for (const f of F) B.i.push(b + f[0], b + f[1], b + f[2]);
  return [s, B.i.length - s];
}
function geo(B) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(B.p), 3)); g.setAttribute('col', new T.BufferAttribute(new Uint8Array(B.c), 4, true)); g.setAttribute('zcol', new T.BufferAttribute(new Uint8Array(B.z), 3, true)); g.setAttribute('along', new T.BufferAttribute(new Float32Array(B.u), 1)); g.setIndex(new T.BufferAttribute(new Uint32Array(B.i), 1)); return g; }
const undelta = a => { const r = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push([x / 10, y / 10]); } return r; };
const inRing = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
// Clipper output -> [outline, holes...] groups
function groups(P) { const O = [], H = []; for (const r of P) (Q.area(r) > 0 ? O : H).push(r); const G = O.map(o => [o]); for (const h of H) { const g = G.find(g => inRing(g[0], h[0][0], h[0][1])) || G[0]; if (g) g.push(h); } return G; }

// ---------- tiles ----------
const tiles = new Map(), loading = new Map(), CELL = 60, MAXT = small ? 9 : 22; let tex = new T.TextureLoader();
const key = (t, i) => t * 100000 + i;
function lotOf(k) { const t = tiles.get(Math.floor(k / 100000)); return t && t.lots[k % 100000]; }
async function loadTile(ti) {
  if (tiles.has(ti)) return tiles.get(ti); if (loading.has(ti)) return loading.get(ti);
  const pr = (async () => {
    const [tx, ty] = city.tiles[ti], res = await fetch(`tiles/${tx}_${ty}.json`); if (!res.ok) throw new Error('tile ' + res.status);
    const d = await res.json(), gx = tx * TS - X0, gy = ty * TS - Y0;
    const t = { ti, gx, gy, lots: [], grid: new Map(), used: performance.now(), grp: new T.Group() };
    const put = (r, what) => { let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (const p of r) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); e = Math.max(e, p[1]); } for (let i = Math.floor(a / CELL); i <= b / CELL; i++) for (let j = Math.floor(c / CELL); j <= e / CELL; j++) { const k = i + ',' + j; let q = t.grid.get(k); if (!q) t.grid.set(k, q = { l: [], b: [] }); q[what].push(what === 'l' ? t.lots.length : t.b.length); } };
    t.b = [];
    for (const l of d.l) { const r = undelta(l[12]); put(r, 'l'); const i = t.lots.length;
      t.lots.push({ k: key(ti, i), ssl: l[0], adr: l[1], zone: city.zones[l[2]], fl: l[3], gfa: l[4], homes: l[5], yr: l[6], use: city.uses[l[7]], hd: l[8] < 0 ? '' : city.hd[l[8]], pud: l[9] < 0 ? '' : city.pud[l[9]] || 'yes', h: l[10], sf: l[11], ring: r.map(p => [p[0] + gx, p[1] + gy]), codes: l[13], b: [], cover: 0 }); }
    const zc = city.zones.map(z => hex(zoneColor(z))), B = builder();
    for (const b of d.b) { const rs = b.slice(3).map(undelta), w = WALL[b[2]], q = (b[0] * 7 + rs[0].length * 13 + b[1]) % w.length, h = b[1] / 10;
      put(rs[0], 'b'); const L = t.lots[b[0]]; if (L) { L.b.push(t.b.length); L.cover += Math.abs(rs.reduce((s, r) => s + Q.area(r), 0)); }
      const rg = prism(B, rs.map(r => r.map(p => [p[0], -p[1]])), h, w[Math.abs(q)], L ? zc[city.zones.indexOf(L.zone)] : [200, 200, 200]); t.b.push({ r: rs[0], h, rg, lot: b[0], off: false, col: w[Math.abs(q)] }); }
    const ph = tex.load(`photo/${tx}_${ty}.jpg`, () => { bm.uniforms.hasMap.value = gm.uniforms.hasMap.value = 1; pl.visible = true; redraw(); }); ph.anisotropy = 4;
    const bm = bmat(3.2, 3.6, ph), gm = gmat(ph); bm.uniforms.hasMap.value = 0;
    const g = geo(B); g.boundingSphere = new T.Sphere(new T.Vector3(TS / 2, 20, -TS / 2), TS * .95); t.idx = g.index.array.slice(); t.mesh = new T.Mesh(g, bm);
    const pg = new T.PlaneGeometry(TS, TS); pg.rotateX(-Math.PI / 2); pg.translate(TS / 2, 0, -TS / 2); const pl = new T.Mesh(pg, gm); pl.visible = false;
    t.nearU = gm.uniforms.nr; t.mesh.layers.enable(1); if (N) N.changed(); t.ph = ph; t.pl = pl; t.grp.add(pl, t.mesh); t.grp.position.set(gx, 0, -gy); scene.add(t.grp); tiles.set(ti, t); hideOld(t); evict(ti); redraw(); return t;
  })().finally(() => loading.delete(ti));
  loading.set(ti, pr); return pr;
}
function evict(keep) {
  if (tiles.size <= MAXT) return; const f = focus(); const held = new Set([...sel].map(k => Math.floor(k / 100000))); held.add(keep);
  const a = [...tiles.values()].filter(t => !held.has(t.ti)).sort((p, q) => far(q, f) - far(p, f));
  while (tiles.size > MAXT && a.length) { const t = a.shift(); if (N) N.dropTile(t); scene.remove(t.grp); t.mesh.geometry.dispose(); t.mesh.material.dispose(); t.pl.geometry.dispose(); t.pl.material.dispose(); t.ph.dispose(); tiles.delete(t.ti); }
}
const far = (t, f) => Math.hypot(t.gx + TS / 2 - f[0], t.gy + TS / 2 - f[1]);
let failed = 0;
async function stream() {
  if (!city || loading.size > 1) return; const f = focus(), R = small ? 2000 : 3300;
  const w = city.tiles.map((t, i) => [Math.hypot(t[0] * TS - X0 + TS / 2 - f[0], t[1] * TS - Y0 + TS / 2 - f[1]), i]).filter(a => a[0] < R).sort((a, b) => a[0] - b[0]).slice(0, MAXT - 1);
  const n = w.find(a => !tiles.has(a[1]) && !loading.has(a[1])); if (!n || failed > 8) return;
  try { await loadTile(n[1]); } catch (e) { failed++; if (failed === 3) tip('Part of the map did not load. Check your connection and reload the page.'); }
}

// ---------- camera ----------
const V = { x: 0, y: 0, d: 900, yaw: -.35, pitch: .82, st: null }; let fly = null;
const focus = () => V.st ? [V.st.x, V.st.y] : [V.x, V.y];
function place() {
  if (V.st) { const s = V.st, c = Math.cos(s.pitch); cam.near = .3; cam.position.set(s.x, 1.75, -s.y); cam.lookAt(s.x + Math.sin(s.yaw) * c, 1.75 + Math.sin(s.pitch), -s.y - Math.cos(s.yaw) * c); U.fogD.value = 3500; }
  else { const c = Math.cos(V.pitch), s = Math.sin(V.pitch); cam.near = Math.max(1, V.d * .02); cam.position.set(V.x - Math.sin(V.yaw) * c * V.d, s * V.d, -V.y + Math.cos(V.yaw) * c * V.d); cam.lookAt(V.x, 0, -V.y); U.fogD.value = 5200 + V.d * 1.6; }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function go(to, ms = 700) { V.st = null; if (still) { Object.assign(V, to); fly = null; redraw(); return; } const a = {}; for (const k in to) a[k] = V[k]; if (to.yaw != null) a.yaw = to.yaw + ((a.yaw - to.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; fly = { a, b: to, t: performance.now(), ms }; redraw(); }
const clampV = () => { V.pitch = Math.max(.12, Math.min(1.54, V.pitch)); V.d = Math.max(35, Math.min(16000, V.d)); };
const ray = new T.Raycaster();
function shoot(px, py) { const r = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2), cam); return ray.ray; }
function ground(px, py) { const r = shoot(px, py), t = -r.origin.y / r.direction.y; return t > 0 && t < 30000 ? [r.origin.x + r.direction.x * t, -(r.origin.z + r.direction.z * t)] : null; }
function tileAt(x, y) { const tx = Math.floor((x + X0) / TS), ty = Math.floor((y + Y0) / TS); return tiles.get(city.at.get(tx + ',' + ty)); }
// Walk along the view ray until it meets a building or the ground.
function pick(px, py) {
  const r = shoot(px, py), o = r.origin, d = r.direction; if (d.y > .15) return null;
  let t = Math.max(0, o.y > 60 && d.y < 0 ? (60 - o.y) / d.y : 0); const end = d.y < -1e-4 ? -o.y / d.y : 1500, st = Math.max(.7, (Math.min(end, 4000) - t) / 1500);
  const at = (x, y, h) => { for (const T_ of near(x, y)) { const c = T_.grid.get(Math.floor((x - T_.gx) / CELL) + ',' + Math.floor((y - T_.gy) / CELL)); if (!c) continue; for (const i of c.b) { const b = T_.b[i]; if (!b.off && b.h > h && b.lot >= 0 && inRing(b.r, x - T_.gx, y - T_.gy)) return T_.lots[b.lot]; } } return null; };
  for (let n = 0; t < end && t < 5000 && n < 6000; t += st, n++) { const x = o.x + d.x * t, y = -(o.z + d.z * t), h = o.y + d.y * t; const s = newAt(x, y, h); if (s) return s; const L = at(x, y, h); if (L) return L; }
  if (end >= 5000 && d.y > -1e-4) return null; return lotAt(o.x + d.x * end, -(o.z + d.z * end));
}
const near = (x, y) => { const a = []; for (const t of tiles.values()) if (x > t.gx - 90 && x < t.gx + TS + 90 && y > t.gy - 90 && y < t.gy + TS + 90) a.push(t); return a; };
function lotAt(x, y) { let best = null; for (const t of near(x, y)) { const c = t.grid.get(Math.floor((x - t.gx) / CELL) + ',' + Math.floor((y - t.gy) / CELL)); if (c) for (const i of c.l) { const L = t.lots[i]; if (inRing(L.ring, x, y) && (!best || L.sf < best.sf)) best = L; } } return best; }
function newAt(x, y, h) { for (const s of sites.values()) { const r = s.res; if (!r || !r.fps || h > r.height / FT || x < s.bb[0] || x > s.bb[2] || y < s.bb[1] || y > s.bb[3]) continue; if (r.fps.some(p => p.reduce((c, q) => c !== inRing(q, x, y), false))) return lotOf(s.lots[0]) || null; } return null; }

let N = null;
// ---------- state: selection and rezoned sites ----------
const sel = new Set(), sites = new Map(), siteOf = new Map(), hist = []; let peek = false, adding = false, picking = false, curZone = '', skipped = null, groupsSel = null;
const SEG = n => (document.querySelector(`input[name=${n}]:checked`) || {}).value, built = () => SEG('built'), histStay = () => SEG('hist') !== 'go';
const opt = () => ({ iz: $('iz').checked, shops: $('shops').checked, perHome: Math.max(400, Math.min(3000, +$('per').value || 930)) });
const STAY = /^(Educational|Public Service|Embassy|Recreational|Museums|Special Purpose \(Mem|Medical|Health Care)/;
const zoneOf = s => s.zone === 'SAME' ? Q.lookup(s.from) : Q.Z[s.zone];
// One switch: where it is on, the Height Act and the zone's own height limit rise together.
function liftOf(s) {
  const w = $('hw').value, H = +$('hh').value; if (!w) return 0; if (w === 'all') return H; if (w === 'pick') return s.pick ? H : 0; if (w === 'dt') return /^D-/.test(s.from) ? H : 0;
  const x = (s.bb[0] + s.bb[2]) / 2 + X0, y = (s.bb[1] + s.bb[3]) / 2 + Y0; if (w === 'out') return inRing(city.lenfant, x, y) ? 0 : H; return city.metro.some(m => Math.hypot(m[0] - x, m[1] - y) < 805) ? H : 0;
}
// Courtyard blocks: a whole group of lots rebuilt as point-access buildings around one yard.
function runCourt(s) { const o = opt(), z = Q.Z[s.zone], f = Q.lookup(s.from); s.lift = liftOf(s); s.br = null; s.pc = null; s.res = Q.court(s.court.B, s.area, z, { ...o, shops: o.shops && f && f.nr && !f.pdr, lift: s.lift, from: f, unzoned: s.from === 'UNZONED' }); }
const top1 = a => { const c = {}; a.forEach(x => c[x] = (c[x] || 0) + 1); return Object.entries(c).sort((p, q) => q[1] - p[1])[0][0]; };
function rezoneCourt(L, zone, many) {
  const ok = [], b = built(); for (const l of L) { const ex = siteOf.get(l.k); if (ex != null) drop(ex); }
  for (const l of L) { let why = ''; if (many) { if (histStay() && l.fl & 3) why = 'hist'; else if (l.fl & 4 || STAY.test(l.use) || !l.use && l.zone === 'UNZONED') why = 'inst'; else if ($('keepb').checked && l.gfa > 1.8 * l.sf && l.gfa > 6000) why = 'dense'; } if (why) skipped[why] = (skipped[why] || 0) + 1; else ok.push(l); }
  if (!ok.length) return; const S = new Set(ok.map(l => l.k)), bx = ok.reduce((q, l) => { const c = bbox(l.ring); return [Math.min(q[0], c[0]), Math.min(q[1], c[1]), Math.max(q[2], c[2]), Math.max(q[3], c[3])]; }, [1e9, 1e9, -1e9, -1e9]), keep = [];
  for (const t of tiles.values()) for (const l of t.lots) { if (S.has(l.k)) continue; const p = l.ring[0]; if (p[0] > bx[0] - 150 && p[0] < bx[2] + 150 && p[1] > bx[1] - 150 && p[1] < bx[3] + 150) keep.push(l.ring); }
  const P = Q.blocks(ok.map(l => ({ k: l.k, ring: l.ring, codes: l.codes })), keep); let used = 0; skipped.blocks = 0; skipped.blds = 0;
  for (const q of P) {
    let B = q.B, ks = q.lots, pads = [q.ring], land = Q.area(q.ring); const F = top1(ks.length ? ks.map(k => lotOf(k).zone) : [ok[0].zone]);
    if (b !== 'all' && many) { const fz = Q.lookup(F), house = fz && (fz.per || fz.ra1), one = B.map(x => { const r = Q.court([x], x.a, Q.Z[zone], { ...opt(), shops: false, from: fz }), w = x.lots.map(lotOf); return { x, g: r.gfa, h: r.homes, eg: w.reduce((s, l) => s + l.gfa, 0), eh: w.reduce((s, l) => s + l.homes, 0) }; }).filter(o => o.x.lots.length).sort((m, n) => m.eg / m.g - n.eg / n.g); const want = PACE[b] * ks.length; let add = 0; if (house) skipped.exp += want;
      B = one.filter(o => { if (!house) return o.eg < SOFT[b] * o.g; const n = o.h - o.eh; if (n <= 0 || add + n / 2 > want) return false; add += n; return true; }).map(o => o.x); skipped.pace += one.length - B.length; if (!B.length) continue; ks = [...new Set(B.flatMap(x => x.lots))]; pads = ks.map(k => lotOf(k).ring); land = pads.reduce((s, r) => s + Q.area(r), 0); }
    const W = ks.map(lotOf).filter(Boolean); if (!W.length) continue; const s = mkSite(W, zone); Object.assign(s, { from: F, ring: q.ring, codes: q.codes, bb: bbox(q.ring), area: land, merged: true, pick: $('hw').value === 'pick', court: { B, pads, E: q.E } }); runCourt(s); setSite(s); used += W.length; skipped.blocks++; skipped.blds += B.length;
  }
  skipped.street = ok.length - used - (b === 'all' ? 0 : 1e9) > 0 ? ok.length - used : 0; if (!P.length) tip('No street frontage wide enough for a courtyard building here. Select more lots on the block.');
}
function run(s) { if (s.court) { runCourt(s); return; } const o = opt(), z = zoneOf(s); if (!z) { s.res = { error: 'This zone is not modeled, so pick a new zone for it.' }; return; } if (z.six && s.front == null) s.front = frontOf(s); s.lift = liftOf(s); s.pc = undefined; s.res = Q.design(s, z, { ...o, lift: s.lift, from: s.from ? Q.lookup(s.from) : null, unzoned: s.from === 'UNZONED', map: s.zone !== 'SAME' && s.from !== s.zone }); if (s.res.fps) s.res.name = z.name || z.k; }
// How far back today's building sits, so new ones keep the block's line where they can.
function frontOf(s) { const f = Q.frame(s.ring, s.codes); if (!f) return null; let v = 1e9; for (const k of s.lots) { const t = tiles.get(Math.floor(k / 100000)), l = lotOf(k); if (!l) continue; for (const i of l.b) { const b = t.b[i]; if (Math.abs(Q.area(b.r)) < 28) continue; for (const p of b.r) v = Math.min(v, (p[0] + t.gx - f.o[0]) * f.n[0] + (p[1] + t.gy - f.o[1]) * f.n[1]); } } return v < 1e8 ? Math.max(0, v) : null; }
function byRight(s) { if (s.court) { if (!s.br) { const R = s.lots.map(lotOf).filter(Boolean).map(l => { const r = byRight(mkSite([l], '')); return r && !r.error ? { ...r, a: r.cover * Q.area(l.ring) } : { homes: l.homes, izHomes: 0, gfa: l.gfa, height: l.h, a: l.cover, floors: 0 }; }); const S = k => R.reduce((q, r) => q + (r[k] || 0), 0); s.br = { homes: S('homes'), izHomes: S('izHomes'), gfa: S('gfa'), height: Math.max(...R.map(r => r.height)), floors: Math.max(...R.map(r => r.floors)), cover: S('a') / s.area }; } return s.br; }  const z = s.from && Q.lookup(s.from); return z && !z.open ? Q.design(s, z, { ...opt(), from: z, map: false }) : null; }
const bbox = r => r.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
function mkSite(L, zone) { return { lots: L.map(l => l.k), zone, from: L[0].zone, ring: L[0].ring, codes: L[0].codes, area: Q.area(L[0].ring), bb: bbox(L[0].ring), was: { gfa: L.reduce((s, l) => s + l.gfa, 0), homes: L.reduce((s, l) => s + l.homes, 0) } }; }
function merged(L) {
  const P = Q.offset(Q.union(Q.offset(L.map(l => l.ring), .35)), -.35).filter(r => Q.area(r) > 0); if (P.length !== 1) return null;
  const ring = P[0].filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .3; });
  const E = []; for (const l of L) l.ring.forEach((a, i) => { const b = l.ring[(i + 1) % l.ring.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (n > .5) E.push({ a, b, n, c: l.codes[i] }); });
  const codes = ring.map((a, i) => { const b = ring[(i + 1) % ring.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tl = Math.hypot(b[0] - a[0], b[1] - a[1]); let best = 1.2, c = 0; for (const e of E) { const ux = (e.b[0] - e.a[0]) / e.n, uy = (e.b[1] - e.a[1]) / e.n, k = Math.max(0, Math.min(e.n, (m[0] - e.a[0]) * ux + (m[1] - e.a[1]) * uy)), d = Math.hypot(m[0] - e.a[0] - ux * k, m[1] - e.a[1] - uy * k); if (Math.abs(ux * (b[0] - a[0]) + uy * (b[1] - a[1])) / tl > .9 && d < best) { best = d; c = e.c; } } return c; });
  const big = L.slice().sort((a, b) => b.sf - a.sf)[0], s = mkSite([big], ''); s.lots = L.map(l => l.k); s.ring = ring; s.codes = codes; s.area = Q.area(ring); s.bb = bbox(ring); s.was = { gfa: L.reduce((q, l) => q + l.gfa, 0), homes: L.reduce((q, l) => q + l.homes, 0) }; s.merged = true; return s;
}
const save = () => { hist.push([...sites.values()].map(s => ({ ...s }))); if (hist.length > 40) hist.shift(); };
function drop(id) { const s = sites.get(id); if (!s) return; s.lots.forEach(k => siteOf.delete(k)); sites.delete(id); }
function setSite(s) { s.lots.forEach(k => { const o = siteOf.get(k); if (o != null) drop(o); }); const id = s.lots[0]; sites.set(id, s); s.lots.forEach(k => siteOf.set(k, id)); }
const chosen = () => [...sel].map(lotOf).filter(Boolean);

// Pace of building on house lots, in added homes per lot over ten years.
// Aggressive: DC Policy Center's estimate of 4,500 homes in ten years, over the city's 53,938 single-family lots. Moderate: Portland's inner-neighborhood rate, about 3.5 homes per 1,000 lots a year.
const PACE = { agg: 4500 / 53938, mod: .035 }, SOFT = { agg: .35, mod: .2 };
function rezone(zone, keep) {
  const L = chosen(); if (!L.length) return; if (!keep) save(); curZone = zone; const many = L.length > 1, done = new Set(), b = built(), pick = $('hw').value === 'pick', cand = []; skipped = { hist: 0, inst: 0, big: 0, street: 0, pace: 0, exp: 0 };
  if (zone && Q.Z[zone] && Q.Z[zone].court) { groupsSel = null; rezoneCourt(L, zone, many); after(); return; }
  if (groupsSel && zone) { const s = { ...groupsSel, zone, pick }; run(s); if (s.res.error) { tip(s.res.error); return; } setSite(s); after(); return; }
  for (const l of L) {
    const ex = sites.get(siteOf.get(l.k)); if (ex && done.has(ex)) continue;
    if (!zone) { if (ex) drop(siteOf.get(l.k)); continue; }
    if (ex && ex.court) drop(siteOf.get(l.k)); const s = ex && ex.merged && !ex.court ? { ...ex, zone, pick } : { ...mkSite([l], zone), pick, style: ex && ex.style, col: ex && ex.col }; run(s); done.add(s);
    if (many && !s.merged) {
      let why = ''; if (histStay() && l.fl & 3) why = 'hist'; else if (l.fl & 4 || STAY.test(l.use) || !l.use && l.zone === 'UNZONED') why = 'inst'; else if (s.res.error || !(s.res.gfa > 0)) why = 'street'; else if ($('keepb').checked && l.gfa > .6 * s.res.gfa && !(zoneOf(s) || {}).six) why = 'big'; else if ((zoneOf(s) || {}).six && l.homes >= s.res.homes) why = 'big';
      if (ex) drop(siteOf.get(l.k)); if (why) { skipped[why]++; continue; }
      if (b === 'all') setSite(s); else cand.push([s, l]);
    } else if (s.res.error) { if (ex) drop(siteOf.get(l.k)); skipped.street++; tip(s.res.error); continue; } else setSite(s);
  }
  if (cand.length) {
    const house = cand.filter(([s]) => { const z = zoneOf(s); return z.six || z.per || z.ra1; }), big = cand.filter(c => !house.includes(c));
    house.sort((p, q) => q[0].res.gfa / Math.max(400, q[1].gfa) - p[0].res.gfa / Math.max(400, p[1].gfa)); const want = PACE[b] * house.length; skipped.exp = want; let add = 0;
    for (const [s, l] of house) { const g = Math.max(1, s.res.homes - l.homes); if (add + g / 2 <= want) { setSite(s); add += g; } else skipped.pace++; }
    for (const [s, l] of big) { if (l.gfa < SOFT[b] * s.res.gfa) setSite(s); else skipped.pace++; }
  }
  after();
}
function after() { for (const t of tiles.values()) hideOld(t); buildNew(); rebuild(); panel(); snap(); redraw(); }

// ---------- drawing the changes ----------
let LMK = null;
function hideOld(t) {
  const ix = t.mesh.geometry.index; let ch = false;
  const dc = new Set(); for (const b of t.b) { const rz = !peek && b.lot >= 0 && siteOf.has(key(t.ti, b.lot)), off = rz || !!b.det || (LMK ? (b.lm === undefined ? (b.lm = LMK.hides(t, b)) : b.lm) : false); if (b.det && b.doff !== rz) { b.doff = rz; const g = b.dc.m.geometry.index; if (rz) g.array.fill(0, b.ds, b.ds + b.dn); else g.array.set(b.dc.idx.subarray(b.ds, b.ds + b.dn), b.ds); dc.add(g); } if (off === b.off) continue; b.off = off; ch = true; const [s, n] = b.rg; if (off) ix.array.fill(0, s, s + n); else ix.array.set(t.idx.subarray(s, s + n), s); }
  dc.forEach(g => g.needsUpdate = true); if (ch) ix.needsUpdate = true; if ((ch || dc.size) && N) N.changed();
}
const ov = new T.Group(), nb = new T.Group(); scene.add(ov, nb); let kitM = null, builtAt = [0, 0], partial = false; const padM = gmat(null, '#d9d4c8');
const flat = P => P.map(p => [p[0], -p[1]]);
function clearOv() { for (const m of ov.children) m.geometry.dispose(); ov.clear(); }
const hash = k => { let h = k ^ 0x9e3779b9; h = Math.imul(h ^ h >>> 16, 0x45d9f3b); h = Math.imul(h ^ h >>> 16, 0x45d9f3b); return (h ^ h >>> 16) >>> 0; };
const mats = {}, HOUSEY = ['twin', 'corner', 'lean', 'eave', 'corner', 'twin', 'fold', 'shelf', 'shelf'], ROWY = ['row', 'fold', 'row', 'row', 'shelf', 'row', 'fold'], TALL = ['twinw', 'steel', 'wave'], MIDR = ['grid', 'twinw', 'grid', 'steel'];
// Pieces of a site that suit a small-building design: near-rectangular, up to 4 floors, house-width.
function pieces(s) {
  const r = s.res, f = r.frame; if (r.rect) return [{ fr: f, q: r.rect, n: r.floors }]; if (r.shopSf || r.floors > 4 || r.z && r.z.pdr) return null; const out = [];
  for (const p of r.fps) { if (p.length !== 1) return null; const U = p[0].map(a => [(a[0] - f.o[0]) * f.t[0] + (a[1] - f.o[1]) * f.t[1], (a[0] - f.o[0]) * f.n[0] + (a[1] - f.o[1]) * f.n[1]]), u0 = Math.min(...U.map(a => a[0])), u1 = Math.max(...U.map(a => a[0])), v0 = Math.min(...U.map(a => a[1])), v1 = Math.max(...U.map(a => a[1])), w = u1 - u0, d = v1 - v0; if (w < 3.8 || w > 15 || d < 5 || d > 30 || Q.area(p[0]) < .9 * w * d) return null;
    const flip = r.lots > 1 && (v0 + v1) / 2 > (f.v0 + f.v1) / 2 && v0 - f.v0 > d * .8; const gl = r.fps.length === 1 ? u0 - f.u0 > .7 : false, gr = r.fps.length === 1 ? f.u1 - u1 > .7 : false;
    if (flip) { const o = [f.o[0] + f.t[0] * u1 + f.n[0] * v1, f.o[1] + f.t[1] * u1 + f.n[1] * v1]; out.push({ fr: { o, t: [-f.t[0], -f.t[1]], n: [-f.n[0], -f.n[1]], v0: v1 - f.v1, v1: d + 6 }, q: { u: 0, w, v: 0, d, gl, gr }, n: r.floors }); } else out.push({ fr: f, q: { u: u0, w, v: v0, d, gl, gr }, n: r.floors }); }
  return out.length ? out : null;
}
function look(s, i = 0) {
  if (s.court) { const h = hash(s.lots[0] * 31 + i * 977), st = Kit.COURT.includes(s.style) ? s.style : ['haus', 'haus', 'haus', 'grid', 'haus', 'twinw'][h % 6]; return { st, h, col: s.col != null ? s.col : hash(h) % Kit.PAL[st].length, p: null }; }
  const h = hash(s.lots[0] * 31 + i * 977), P = s.pc === undefined ? (s.pc = pieces(s)) : s.pc, p = P && P[i % P.length]; let st = s.style;
  if (p) { const ok = q => Kit.SMALL.includes(q) && (p.q.w > 8.2 || ['row', 'fold', 'shelf'].includes(q) || p.q.w > 6.5 && q === 'lean') && (p.n === 3 || !['lean', 'twin', 'eave'].includes(q)); if (!ok(st)) { const pool = (/^R-[12]/.test(s.from) && P.length < 3 && s.res.frame.u1 - s.res.frame.u0 > 9 ? HOUSEY : ROWY).filter(ok); st = pool[h % pool.length] || 'row'; } }
  else if (!Kit.BIG.includes(st)) { const pool = s.res.floors >= 7 ? TALL : MIDR; st = pool[h % pool.length]; }
  return { st, h, col: s.col != null ? s.col : hash(h) % Kit.PAL[st].length, p };
}
function edges(s) { const E = s.ring.map((a, i) => { const b = s.ring[(i + 1) % s.ring.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { a, n, t: [(b[0] - a[0]) / n, (b[1] - a[1]) / n], c: s.codes[i] }; }); return (x, y, tx, ty) => { let best = 9, k = 'other'; for (const e of E) { if (Math.abs(tx * e.t[0] + ty * e.t[1]) < .9) continue; const d = Math.abs((x - e.a[0]) * -e.t[1] + (y - e.a[1]) * e.t[0]), q = (x - e.a[0]) * e.t[0] + (y - e.a[1]) * e.t[1]; if (q < -2 || q > e.n + 2) continue; if (d < best) { best = d; k = e.c >= 10 ? 'street' : e.c === 0 && d < .7 ? 'party' : 'other'; } } return k; }; }
function drawCourt(B, s) {
  const { pads, E } = s.court, D = s.res.blds, bb = D.map(b => bbox(b.fp)), hit = (x, y, no) => D.some((b, i) => i !== no && x > bb[i][0] && x < bb[i][2] && y > bb[i][1] && y < bb[i][3] && inRing(b.fp, x, y));
  const street = (x, y, tx, ty) => E.some(e => Math.abs(tx * e.t[0] + ty * e.t[1]) > .93 && Math.abs((x - e.a[0]) * -e.t[1] + (y - e.a[1]) * e.t[0]) < 2.2 && (q => q > -4 && q < e.n + 4)((x - e.a[0]) * e.t[0] + (y - e.a[1]) * e.t[1]));
  D.forEach((b, i) => { const k = look(s, i), kind = (x, y, tx, ty) => hit(x + ty * .5, y - tx * .5, i) ? 'party' : street(x, y, tx, ty) ? 'street' : pads.some(r => inRing(r, x + ty * .6, y - tx * .6)) ? 'other' : 'party'; Kit.big(B, [[b.fp]], b.h / FT, b.n, b.g / FT, k.st, k.col, kind, s.res.shopSf > 0); });
  let yard = Q.diff(pads.length > 1 ? Q.union(pads) : pads, D.map(b => b.fp)); Kit.slab(B, groups(yard), .1, Kit.C.grass, Kit.M.leaf); let seed = hash(s.lots[0]); const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const a = Q.offset(yard, -3), c = Q.offset(a, -1.5); if (a.length) Kit.slab(B, groups(Q.diff(a, c)), .16, Kit.C.pave, 0);
  const pts = []; for (const r of c) { const q = bbox(r), n = Math.min(60, Math.abs(Q.area(r)) / 95); if (Q.area(r) < 40) continue; for (let i = 0, g = 0; i < n && g < 400; g++) { const x = q[0] + R() * (q[2] - q[0]), y = q[1] + R() * (q[3] - q[1]); if (!Q.inPoly(c, x, y) || pts.some(p => Math.hypot(p[0] - x, p[1] - y) < 5.5)) continue; pts.push([x, y]); i++; } } Kit.grove(B, pts, seed % 97);
}
function buildNew() {
  for (const m of nb.children) m.geometry.dispose(); nb.clear(); partial = false; const f = focus(); builtAt = f.slice(); if (N) { N.yardTrees([]); N.changed(); } if (peek || !sites.size) return;
  kitM = kitM || Kit.material(U); const B = Kit.buffer(), G = builder(), by = {}, max = small ? 1.6e6 : 5e6;
  const L = [...sites.values()].filter(s => s.res && s.res.fps).map(s => [Math.hypot((s.bb[0] + s.bb[2]) / 2 - f[0], (s.bb[1] + s.bb[3]) / 2 - f[1]), s]).sort((a, b) => a[0] - b[0]);
  for (const [d, s] of L) {
    const r = s.res, zc = hex(zoneColor(s.zone === 'SAME' ? s.from : s.zone)), k0 = look(s);
    if (d < 2600 && B.i.length < max) {
      B.zc = zc; if (s.court) drawCourt(B, s); else if (s.pc) { s.pc.forEach((p, i) => { const k = look(s, i); const D = Kit.small(B, p.fr, p.q, k.st, k.col, k.h, { n: p.n }); if (r.rect) Kit.yard(B, s.ring, p.fr, p.q, k.h, D, s.codes.map(c => c >= 10)); }); if (!r.rect) prism(G, [flat(s.ring)], .1, [0, 0, 0], [0, 0, 0]); }
      else { const kind = edges(s); r.fps.forEach((p, i) => { const k = look(s, i); Kit.big(B, groups(p), r.height / FT, r.floors, r.ground / FT, k.st, k.col, kind, r.shopSf > 0); }); prism(G, [flat(s.ring)], .1, [0, 0, 0], [0, 0, 0]); }
    if (s.court && 0) {} } else { partial = true; const k = r.up + '_' + r.ground, b = by[k] || (by[k] = builder()), w = Kit.PAL[k0.st][k0.col % Kit.PAL[k0.st].length].wall; for (const p of r.fps) for (const g of groups(p)) prism(b, g.map(flat), r.height / FT, w, zc); prism(G, [flat(s.ring)], .1, [0, 0, 0], [0, 0, 0]); }
  }
  if (B.n) { const m = new T.Mesh(Kit.geometry(B), kitM); m.frustumCulled = false; m.layers.enable(1); nb.add(m); if (N) N.yardTrees(B.trees); }
  for (const k in by) { const [u, g] = k.split('_').map(Number); const m = mats[k] || (mats[k] = bmat(u / FT, g / FT, null)); const q = new T.Mesh(geo(by[k]), m); q.layers.enable(1); nb.add(q); }
  if (G.n) { padM.side = T.DoubleSide; nb.add(new T.Mesh(geo(G), padM)); }
}
function rebuild() {
  clearOv();
  const L = chosen();
  if (L.length) {
    const pts = []; for (const l of L) if (L.length < 3 || peek || !siteOf.has(l.k)) l.ring.forEach((a, i) => { const b = l.ring[(i + 1) % l.ring.length]; pts.push(a[0], .5, -a[1], b[0], .5, -b[1]); });
    if (pts.length) line(pts, '#c8102e', 1); const F = builder(); for (const l of L) if (peek || !siteOf.has(l.k)) prism(F, [flat(l.ring)], .2, [0, 0, 0], [0, 0, 0]);
    const m = new T.Mesh(geo(F), new T.MeshBasicMaterial({ color: '#c8102e', transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false })); m.renderOrder = 2; if (F.n) ov.add(m);
    if ($('limit').checked && !peek && L.length <= 60) {
      const E = [], W = builder(), seen = new Set(); for (const l of L) { const s = sites.get(siteOf.get(l.k)); if (!s || seen.has(s) || !s.res.envelope) continue; seen.add(s); const h = s.res.limH / FT; for (const p of s.res.envelope) for (const g of groups(p)) { prism(W, g.map(flat), h, [0, 0, 0], [0, 0, 0]); for (const r of g) r.forEach((a, i) => { const b = r[(i + 1) % r.length]; E.push(a[0], h, -a[1], b[0], h, -b[1], a[0], 0, -a[1], a[0], h, -a[1]); }); } }
      if (E.length) { line(E, '#1d4ed8', 1); const w = new T.Mesh(geo(W), new T.MeshBasicMaterial({ color: '#3b82f6', transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false })); w.renderOrder = 3; ov.add(w); }
    }
  }
}
function line(p, c) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: c })); l.renderOrder = 4; ov.add(l); }

// ---------- panel ----------
const title = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\b(Nw|Ne|Sw|Se)\b/g, c => c.toUpperCase()).replace(/(\d)(St|Nd|Rd|Th)\b/g, (m, a, b) => a + b.toLowerCase());
const useName = u => ({ '': 'No assessment record' }[u] || u.replace(/\(([^)]*)$/, '($1)').replace(/Residential-Single Family \(Row\)/, 'Rowhouse').replace(/Residential-Single Family \(Det\)/, 'Detached house').replace(/Residential-Single Family \(Sem\)/, 'Semi-detached house').replace(/^Residential-/, '').replace(/Vacant-.*/, 'Vacant').replace(/ \((Elevato|Walkup|3 to|2 Unit|Miscellaneo|Miscell|Condominium|Vertical)\)/, '').replace('Parking Lot-Special Purpose', 'Parking lot').replace(/Vehicle Service Station.*/, 'Gas station'));
const name = l => l.adr ? title(l.adr) : 'Lot ' + l.ssl.replace(/\s+/g, ' ');
function agg() {
  const L = chosen(), seen = new Set(), a = { t: [0, 0, 0, 0], n: [0, 0, 0, 0], r: [0, 0, 0, 0], area: 0, new: 0, izU: false, nU: false, cov: [0, 0, 0], est: false }; // homes, izHomes, gfa, h
  for (const l of L) {
    const s = sites.get(siteOf.get(l.k)); if (s && seen.has(s)) continue; if (s) seen.add(s);
    const ls = s ? s.lots.map(lotOf).filter(Boolean) : [l], A = s ? s.area * SF : l.sf, w = s ? s.was : l, h = Math.max(...ls.map(x => x.h)); a.area += A;
    if (ls.some(x => !(x.fl & 8) && x.gfa)) a.est = true;
    const site = s || groupsSel || mkSite([l], ''), n = !groupsSel || s ? byRight(site) : null, cv0 = ls.reduce((q, x) => q + x.cover, 0);
    a.t[0] += w.homes; a.t[2] += w.gfa; a.t[3] = Math.max(a.t[3], h); a.cov[0] += cv0;
    const stays = L.length > 1 && !groupsSel && sites.size && !s && $('zone').value;
    if (n && !n.error && !stays) { a.n[0] += n.homes; a.n[1] += n.izHomes || 0; a.n[2] += n.gfa; a.n[3] = Math.max(a.n[3], n.height); a.cov[1] += n.cover * site.area; a.nr = n; } else if (L.length > 1 && !groupsSel) { a.n[0] += w.homes; a.n[2] += w.gfa; a.n[3] = Math.max(a.n[3], h); a.cov[1] += cv0; if (!n) a.un = (a.un || 0) + 1; } else a.nU = true;
    if (s && s.res && s.res.fps) { const r = s.res; a.new++; a.one = r; a.r[0] += r.homes; if (r.izHomes == null) a.izU = true; a.r[1] += r.izHomes || 0; a.r[2] += r.gfa; a.r[3] = Math.max(a.r[3], r.height); a.cov[2] += r.cover * s.area; }
    else { a.r[0] += w.homes; a.r[2] += w.gfa; a.r[3] = Math.max(a.r[3], h); a.cov[2] += cv0; }
  }
  a.sites = seen.size + L.filter(l => !siteOf.has(l.k)).length; return a;
}
function panel() {
  const L = chosen(), n = L.length, tb = $('tab').tBodies[0]; $('zone').disabled = !n; $('areaopts').hidden = n < 2; $('merge').disabled = n < 2 || n > 40;
  $('restore').disabled = !L.some(l => siteOf.has(l.k)); $('undo').disabled = !hist.length; $('hold').disabled = !sites.size; looks(); $('flags').replaceChildren(); tb.replaceChildren(); $('why').textContent = '';
  const flag = t => { const li = document.createElement('li'); li.textContent = t; $('flags').append(li); };
  if (!n) { $('name').textContent = 'Click a lot'; $('facts').textContent = 'Pick a lot on the map, then choose a new zone for it.'; $('tabh').textContent = 'This lot'; $('zd').textContent = ''; $('zone').value = ''; totals(); return; }
  const z = new Set(L.map(l => (sites.get(siteOf.get(l.k)) || {}).zone || '')); if (!groupsSel) $('zone').value = z.size === 1 ? [...z][0] : curZone; else if (!L.some(l => siteOf.has(l.k))) $('zone').value = '';
  const zz = $('zone').value === 'SAME' ? n === 1 && Q.lookup(L[0].zone) : Q.Z[$('zone').value]; $('zd').textContent = $('zone').value === 'SAME' && !zz ? 'Each lot keeps its zone and is built out under it.' : zz ? describe(zz) : 'Pick a zone to see a stand-in building.';
  const a = agg(), one = n === 1 || a.sites === 1;
  if (n === 1) { const l = L[0], cz = Q.lookup(l.zone); $('name').textContent = name(l); $('facts').textContent = [l.zone === 'UNZONED' ? 'Unzoned' : `Zoned ${l.zone}${l.fl & 16 ? ' (IZ+)' : ''}`, `${nf(l.sf)} sq ft lot`, useName(l.use), l.yr > 1700 ? 'built ' + l.yr : ''].filter(Boolean).join(', ');
    if (l.fl & 1) flag('Landmark. Demolition needs historic preservation review and is rarely approved.'); else if (l.fl & 2) flag(`Contributing building in the ${l.hd || 'historic district'}. Demolition is rarely approved.`); else if (l.hd) flag(`In the ${l.hd}, so new buildings need design review.`);
    if (l.pud) flag('Covered by a planned unit development, which sets its own limits.'); if (l.fl & 4) flag('Federal or District reservation, usually parkland.'); if (cz && cz.approx) flag(`"Allowed now" uses base ${l.zone.split('/')[0]} rules. The /${l.zone.split('/').slice(1).join('/')} suffix can add limits.`); if (!cz) flag(l.zone === 'UNZONED' ? 'Unzoned, which usually means federal land.' : `${l.zone} is not modeled here.`); if (cz && cz.sp === 2) flag(`Limits vary inside ${l.zone}. "Allowed now" uses the highest, so check the code for this parcel.`);
    { const s = sites.get(siteOf.get(l.k)); if (s && s.res && s.res.alley) flag('Alley lot, so it follows the alley rules in effect since July 17, 2026.'); if (s && s.lift && s.res && s.res.z && s.res.z.lifted) flag(`Height Act and zoning height both lifted to ${s.lift} ft here.`); }
  } else { const c = {}; L.forEach(l => c[l.zone] = (c[l.zone] || 0) + 1); $('name').textContent = a.sites === 1 ? `One site from ${n} lots` : `${nf(n)} lots`; $('facts').textContent = `${nf(a.area)} sq ft (${(a.area / 43560).toFixed(1)} acres), zoned ` + Object.entries(c).sort((p, q) => q[1] - p[1]).slice(0, 4).map(e => e[0]).join(', ') + (Object.keys(c).length > 4 ? ' and others' : '');
    const h = L.filter(l => l.fl & 3).length; if (h) flag(`${nf(h)} ${h === 1 ? 'lot has a' : 'lots have a'} landmark or contributing historic building.`); if (a.un) flag(`${nf(a.un)} ${a.un === 1 ? 'lot is' : 'lots are'} in zones this page does not model. "Allowed now" counts what is there today for those.`); }
  $('tabh').textContent = one ? (n > 1 ? 'This site' : 'This lot') : 'These lots';
  const sN = groupsSel && !a.new, dash = '\u2013', rz = a.new, x = (v, f, ok) => ok ? f(v) : dash, F = v => nf(v), rowsT = [
    ['Homes', F(a.t[0]), x(a.n[0], F, !a.nU), x(a.r[0], F, rz)], ['Affordable homes required', dash, x(a.n[1], F, !a.nU), a.izU ? 'n/a' : x(a.r[1], F, rz)],
    ['Floor area, sq ft', F(a.t[2]) + (a.est && one ? ' est.' : ''), x(a.n[2], F, !a.nU), x(a.r[2], F, rz)], ['Floor area ratio', (a.t[2] / a.area).toFixed(2), x(a.n[2] / a.area, v => v.toFixed(2), !a.nU), x(a.r[2] / a.area, v => v.toFixed(2), rz)],
    [one ? 'Height, ft' : 'Tallest, ft', a.t[3] ? F(a.t[3]) : dash, x(a.n[3], F, !a.nU), x(a.r[3], F, rz)]];
  if (one) rowsT.push(['Floors', dash, a.nr && !a.nU ? F(a.nr.floors) : dash, rz ? F(a.one.floors) : dash]);
  rowsT.push(['Lot covered', F(Math.min(100, a.cov[0] * SF / a.area * 100)) + '%', x(a.cov[1] * SF / a.area * 100, v => F(v) + '%', !a.nU), x(a.cov[2] * SF / a.area * 100, v => F(v) + '%', rz)]);
  for (const r of rowsT) { const tr = tb.insertRow(); r.forEach((c, i) => { const e = document.createElement(i ? 'td' : 'th'); if (!i) e.scope = 'row'; e.textContent = c; tr.append(e); }); }
  if (one && rz && !(skipped && skipped.blds && n > 1 && built() !== 'all')) $('why').textContent = why(a.one); else if (!one && skipped && $('zone').value) {
    const cz = Q.Z[$('zone').value] && Q.Z[$('zone').value].court, p = [cz ? (skipped.blds ? `${nf(skipped.blds)} buildings in ${nf(skipped.blocks)} ${skipped.blocks === 1 ? 'group' : 'groups'}.` : 'No courtyard buildings here.') : `${nf(a.new)} of ${nf(a.sites)} lots get a new building.`], s = skipped; const w = (k, t) => s[k] && p.push(`${nf(s[k])} ${s[k] === 1 ? 'stays' : 'stay'}: ${t}.`); w('hist', 'landmark or contributing building'); w('inst', 'park, school, embassy or public building'); w('dense', 'already built densely'); w('big', 'already has as many homes, or over 60% of the new floor area'); w('street', 'no street or alley frontage, too small or irregular'); if (built() !== 'all') { const B = built() === 'agg' ? 'aggressive' : 'moderate'; p.push(s.pace ? `${nf(s.pace)} more ${cz ? 'buildings ' : ''}could be built but aren't at the ${B} realistic pace${s.exp ? `, which means about ${s.exp < 10 ? s.exp.toFixed(1) : nf(s.exp)} added homes on these house lots in ten years` : ''}.` : ''); } if (built() === 'all') p.push(cz ? 'The rest of the land becomes shared yard, including alleys. Read the total as a ceiling, not a forecast.' : 'Every eligible lot is built, each on its own. Read the total as a ceiling, not a forecast.'); $('why').textContent = p.join(' '); }
  totals();
}
function describe(z) { if (z.court) return `Rebuilds the lots you select as separate point-access buildings around one shared yard. Each is about 60 ft wide, 40 ft deep and up to ${z.st === 4 ? 'four' : 'six'} stories, built wall to wall along the street with one stair and about two homes a floor. Based on Courtyard Urbanist. Works best on a whole block.`; if (z.six) return `Up to ${z.six === 6 ? 'six' : 'four'} homes by right, three stories, up to 40 ft and ${Math.round(z.occ * 100)}% of the lot. No floor area ratio, front or side setback, or parking minimum. ${z.six === 6 ? 'Based on proposals from Greater Greater Washington and DC YIMBYs.' : 'A gentler version in the spirit of the D.C. Policy Center handbook, with a 1,400 sq ft minimum lot.'}`; const b = []; b.push(z.far == null ? (z.per ? `${z.per === 1 ? 'One home' : ['', '', 'Two', 'Three', 'Four'][z.per] + ' homes'} per ${nf(z.min)} sq ft lot` : 'No set floor area ratio') : `Floor area ratio ${z.far}${z.farIz ? `, or ${z.farIz} with the inclusionary bonus` : ''}` + (z.per ? `, ${['', '', 'two', 'three', 'four'][z.per]} homes per ${nf(z.min)} sq ft lot` : '')); b.push(`height ${z.street ? 'up to 130 ft by street width' : z.hIz ? `${z.h} ft, or ${z.hIz} with the bonus` : z.h + ' ft'}${z.st ? `, ${z.st} stories` : ''}`); b.push(`${Math.round(z.occ * 100)}% of the lot`); return b.join('. ').replace(/\. h/, '. H') + '.'; }
function why(r) { if (r.bind === 'court') return `${nf(r.lots)} ${r.lots === 1 ? 'building' : 'buildings'} covering ${Math.round(r.cover * 100)}% of the land, averaging ${nf(r.res / r.homes)} sq ft per home including stairs.${r.capped ? ` The Height Act lowers some buildings, because ${r.W ? `a street here is about ${Math.round(r.W)} ft wide` : 'a street here is narrow'}.` : ''}${r.izHomes ? ' Affordable homes are counted in buildings of 10 or more homes.' : ''}`; if (r.bind === 'six') return `Homes and building size are set by the form rules: three stories and up to ${Math.round(r.z.occ * 100)}% of the lot, at ${nf(r.gfa / r.homes)} sq ft per home including halls. ${r.rect.gl || r.rect.gr ? '' : 'It fills the lot from side to side, so homes run front to back.'}`; if (r.bind === 'alley') return `Alley lots here allow ${r.limH} ft and ${r.floors} stories, penthouse included.`;
  const z = r.z, w = r.W ? `${Math.round(r.W)} ft wide` : ''; let s = '';
  if (r.actBinds && r.bind !== 'far') s = `The Height Act sets the size here. The street is about ${w}, which caps the building at ${Math.floor(r.limH)} ft instead of ${z.k}'s ${r.zoneH} ft.`;
  else if (r.bind === 'far') s = `The ${r.farMax} floor area ratio sets the size. It is used up before the ${Math.floor(r.limH)} ft height limit.` + (r.actBinds ? ` The Height Act also lowers that limit from ${r.zoneH} ft, because the street is about ${w}.` : '');
  else if (r.bind === 'homes') s = r.lots > 1 ? `The site divides into ${r.lots} lots. The limit is homes per lot, not building size.` : 'The limit is homes per lot, not building size.' + (r.actBinds ? ` The Height Act caps height at ${Math.floor(r.limH)} ft.` : '');
  else s = `Height, stories and lot coverage set the size. ${z.street && r.W ? `${z.k} ties height to street width, and this street is about ${w}.` : r.farMax && r.far < r.farMax * .98 ? `The building runs out of height at a ratio of ${r.far.toFixed(2)}, under the ${r.farMax} allowed.` : ''}`;
  if (r.izRule && !z.pdr) s += r.izHomes ? ` ${r.izRule} sets aside ${(r.izShare * 100).toFixed(1)}% of the residential floor area.` : ` ${r.izRule}.`; if (z.pdr) s += ' New housing is not allowed in this zone.'; return s.replace(/\.\./g, '.');
}
function totals() { let h = 0, w = 0, z = 0, g = 0; for (const s of sites.values()) { h += s.res.homes || 0; w += s.was.homes; z += s.res.izHomes || 0; g += (s.res.gfa || 0) - s.was.gfa; } $('total').hidden = !sites.size; const d = h - w, sg = v => (v >= 0 ? '+' : '\u2212') + nf(Math.abs(v)); $('tot').textContent = `${nf(sites.size)} ${sites.size === 1 ? 'site' : 'sites'} rezoned: ${sg(d)} homes (${nf(h)} new, ${nf(w)} there today), ${nf(z)} required to be affordable, ${sg(g)} sq ft.`; }
let tt; function tip(s) { $('tip').textContent = s; $('tip').hidden = !s; clearTimeout(tt); if (s) tt = setTimeout(() => $('tip').hidden = true, 6000); }

// ---------- input ----------
function choose(l, plus) { groupsSel = null; skipped = null; if (!plus) sel.clear(); if (l) { const s = sites.get(siteOf.get(l.k)), ks = s ? s.lots : [l.k]; if (plus && sel.has(l.k)) ks.forEach(k => sel.delete(k)); else ks.forEach(k => sel.add(k)); } rebuild(); panel(); redraw(); }
const P = new Map(); let drag = null;
const mode = b => { picking = b; $('area').setAttribute('aria-pressed', b); cv.classList.toggle('sel', b); if (b) tip('Drag a box around the lots you want.'); else tip(''); };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); fly = null; const boxy = (picking || e.shiftKey) && !V.st && e.button === 0 && P.size === 1; drag = { x: e.clientX, y: e.clientY, moved: false, turn: e.button === 2 || e.button === 1 || e.ctrlKey || e.metaKey, boxy, shift: e.shiftKey, two: P.size === 2 ? pinch() : null }; });
const pinch = () => { const [a, b] = [...P.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
cv.addEventListener('pointermove', e => {
  if (!P.has(e.pointerId) || !drag) return; const o = P.get(e.pointerId), dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]);
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true; if (!drag.moved) return;
  if (P.size === 2) { const n = pinch(), p = drag.two || n; if (!V.st) { V.d *= p.d / n.d; V.yaw -= ((n.a - p.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; pan(n.x - p.x, n.y - p.y); clampV(); } drag.two = n; drag.moved = true; }
  else if (drag.boxy) { const r = cv.getBoundingClientRect(), b = $('box').style; $('box').hidden = false; b.left = Math.min(drag.x, e.clientX) - r.left + 'px'; b.top = Math.min(drag.y, e.clientY) - r.top + 'px'; b.width = Math.abs(e.clientX - drag.x) + 'px'; b.height = Math.abs(e.clientY - drag.y) + 'px'; }
  else if (V.st) { V.st.yaw -= dx * .004; V.st.pitch = Math.max(-1, Math.min(1.4, V.st.pitch + dy * .004)); }
  else if (drag.turn) { V.yaw += dx * .005; V.pitch += dy * .005; clampV(); } else pan(dx, dy); redraw();
});
function pan(dx, dy) { const k = V.d * 2 * Math.tan(cam.fov * Math.PI / 360) / cv.clientHeight, fx = -dx * k, fy = dy * k / Math.max(.35, Math.sin(V.pitch)); V.x += fx * Math.cos(V.yaw) + fy * Math.sin(V.yaw); V.y += -fx * Math.sin(V.yaw) + fy * Math.cos(V.yaw); }
const up = e => { if (!P.delete(e.pointerId) || !drag) return; if (P.size) { drag.two = null; drag.moved = true; return; } const d = drag; drag = null; if (e.type === 'pointercancel') { $('box').hidden = true; return; }
  if (d.boxy && d.moved) { $('box').hidden = true; boxSel(d.x, d.y, e.clientX, e.clientY, adding); mode(false); } else if (!d.moved && !d.turn) { const l = pick(e.clientX, e.clientY); if (l || !adding) choose(l, adding || d.shift); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); if (V.st) return; fly = null; const g = ground(e.clientX, e.clientY), o = V.d; V.d *= Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * .003); clampV(); if (g) { const k = 1 - V.d / o; if (Math.hypot(g[0] - V.x, g[1] - V.y) < o * 3) { V.x += (g[0] - V.x) * k; V.y += (g[1] - V.y) * k; } } redraw(); }, { passive: false });
function boxSel(x0, y0, x1, y1, plus) {
  const r = cv.getBoundingClientRect(), a = Math.min(x0, x1) - r.left, b = Math.max(x0, x1) - r.left, c = Math.min(y0, y1) - r.top, d = Math.max(y0, y1) - r.top, v = new T.Vector3(), hit = []; place();
  for (const t of tiles.values()) for (const l of t.lots) { const q = bbox(l.ring); v.set((q[0] + q[2]) / 2, 0, -(q[1] + q[3]) / 2).project(cam); if (v.z > 1) continue; const X = (v.x + 1) / 2 * r.width, Y = (1 - v.y) / 2 * r.height; if (X > a && X < b && Y > c && Y < d) hit.push(l); }
  if (hit.length > 4000) { tip(`That is ${nf(hit.length)} lots. Pick an area with fewer than 4,000.`); return; } if (!hit.length) { tip('No lots in that box.'); return; }
  groupsSel = null; skipped = null; if (!plus) sel.clear(); hit.forEach(l => { const s = sites.get(siteOf.get(l.k)); (s ? s.lots : [l.k]).forEach(k => sel.add(k)); }); rebuild(); panel(); redraw();
}
const keys = new Set();
cv.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if ('wasdqerf'.includes(k) && k.length === 1 && !e.ctrlKey && !e.metaKey || k.startsWith('arrow')) { keys.add(k); fly = null; e.preventDefault(); redraw(); } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
addEventListener('keydown', e => { if (e.key === 'Escape') { if (picking) mode(false); else if (V.st) leave(); } });
function walk(dt) {
  const f = (keys.has('w') || keys.has('arrowup')) - (keys.has('s') || keys.has('arrowdown')), s = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft')), q = keys.has('e') - keys.has('q'), t = keys.has('r') - keys.has('f'), o = V.st || V, v = V.st ? 9 : V.d * .7;
  o.x += (Math.sin(o.yaw) * f + Math.cos(o.yaw) * s) * v * dt; o.y += (Math.cos(o.yaw) * f - Math.sin(o.yaw) * s) * v * dt; o.yaw += q * dt * 1.2; o.pitch += t * dt * (V.st ? .8 : -.8); clampV();
}
const mid = () => { const L = chosen(); if (!L.length) return null; const b = L.reduce((q, l) => { const c = bbox(l.ring); return [Math.min(q[0], c[0]), Math.min(q[1], c[1]), Math.max(q[2], c[2]), Math.max(q[3], c[3])]; }, [1e9, 1e9, -1e9, -1e9]); return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, r: Math.hypot(b[2] - b[0], b[3] - b[1]) }; };
function lookAt() { const m = mid(); if (!m) { tip('Click a lot first.'); return; } const l = chosen()[0], f = Q.frame(l.ring, l.codes); go({ x: m.x, y: m.y, d: Math.max(170, m.r * 3), pitch: .55, ...(f ? { yaw: Math.atan2(f.n[0], f.n[1]) + .5 } : {}) }); }
function stand() {
  const l = chosen()[0]; if (!l) { tip('Click a lot first.'); return; } const s = sites.get(siteOf.get(l.k)) || l, f = Q.frame(s.ring, s.codes); if (!f) { tip('This lot has no street frontage to stand on.'); return; }
  // stand across the widest street the lot faces
  let best = 0, a = f.o, tt_ = f.t, nn = f.n, W = f.frontW, len = 0; s.ring.forEach((p, i) => { const q = s.ring[(i + 1) % s.ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = s.codes[i]; if (c >= 10 && c < 225 && L > 5 && c * 10 + Math.min(L, 60) > best) { best = c * 10 + Math.min(L, 60); a = p; len = L; tt_ = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; nn = [-tt_[1], tt_[0]]; W = c; } });
  const F = { t: tt_, n: nn }, w = Math.max(13, Math.min(W, 160) / FT * .88), h = s.res ? s.res.height / FT : l.h / FT; fly = null; const x = a[0] + F.t[0] * len / 2 - F.n[0] * w, y = a[1] + F.t[1] * len / 2 - F.n[1] * w;
  V.x = x; V.y = y; const o = len / 2 + 9; V.st = { x: x - F.t[0] * o, y: y - F.t[1] * o, yaw: Math.atan2(F.n[0] * w + F.t[0] * o, F.n[1] * w + F.t[1] * o), pitch: Math.min(.45, Math.atan(h * .3 / (w + 6))) }; $('street').setAttribute('aria-pressed', true); tip('Drag to look around. W A S D to walk. Esc to leave.'); cv.focus({ preventScroll: true }); redraw();
}
function leave() { V.st = null; $('street').setAttribute('aria-pressed', false); tip(''); lookAt(); }
$('area').onclick = () => { if (V.st) leave(); mode(!picking); }; $('over').onclick = () => { $('street').setAttribute('aria-pressed', false); go({ d: 2600, pitch: .85, yaw: 0 }); }; $('look').onclick = () => { $('street').setAttribute('aria-pressed', false); lookAt(); }; $('street').onclick = () => V.st ? leave() : stand();
$('add').onclick = () => { adding = !adding; $('add').setAttribute('aria-pressed', adding); if (adding) tip('Click lots to add or remove them.'); };
$('merge').onclick = () => { const L = chosen(), s = merged(L); if (!s) { tip('Those lots do not all touch. Combine only works for lots that share a lot line.'); return; } const z = $('zone').value; groupsSel = s; if (z) rezone(z); else { panel(); tip('Now choose a zone for the combined site.'); } };
$('undo').onclick = () => { const h = hist.pop(); if (!h) return; sites.clear(); siteOf.clear(); h.forEach(s => { sites.set(s.lots[0], s); s.lots.forEach(k => siteOf.set(k, s.lots[0])); }); groupsSel = null; skipped = null; after(); };
$('restore').onclick = () => { save(); const L = chosen(); L.forEach(l => { const i = siteOf.get(l.k); if (i != null) drop(i); }); groupsSel = null; skipped = null; curZone = ''; $('zone').value = ''; after(); };
const hold = b => { if (peek === b) return; peek = b; for (const t of tiles.values()) hideOld(t); buildNew(); rebuild(); redraw(); }, hb = $('hold');
hb.addEventListener('pointerdown', () => hold(true)); for (const n of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) hb.addEventListener(n, () => hold(false)); hb.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') hold(true); }); hb.addEventListener('keyup', () => hold(false)); hb.addEventListener('contextmenu', e => e.preventDefault());
$('zone').onchange = e => rezone(e.target.value);
for (const i of ['iz', 'shops', 'per']) $(i).onchange = () => { const o = opt(); if (i === 'per') $('per').value = o.perHome; for (const s of sites.values()) run(s); if (chosen().length > 1 && !groupsSel && $('zone').value) rezone($('zone').value, true); else after(); };
const again = () => { if (chosen().length > 1 && !groupsSel && $('zone').value) rezone($('zone').value); }; $('keepb').onchange = again;
for (const n of ['built', 'hist']) document.querySelectorAll(`input[name=${n}]`).forEach(e => e.onchange = again);
for (const i of ['hw', 'hh']) $(i).onchange = () => { $('hh').disabled = !$('hw').value; if ($('hw').value === 'pick') for (const l of chosen()) { const s = sites.get(siteOf.get(l.k)); if (s) s.pick = true; } for (const s of sites.values()) { s.pc = undefined; run(s); } if (chosen().length > 1 && !groupsSel && $('zone').value) rezone($('zone').value, true); else after(); };
$('fine').onchange = e => { N.set(e.target.checked); $('trees').disabled = !e.target.checked; }; $('trees').onchange = e => N.showTrees(e.target.checked);
$('mark').onchange = e => { U.mark.value = e.target.checked ? 1 : 0; redraw(); };
const mySites = () => [...new Set(chosen().map(l => sites.get(siteOf.get(l.k))).filter(Boolean))];
$('style').onchange = e => { save(); for (const s of mySites()) { s.style = e.target.value || undefined; s.col = undefined; } after(); }; $('col').onchange = e => { save(); for (const s of mySites()) s.col = e.target.value === '' ? undefined : +e.target.value; after(); };
function looks() { const S = mySites(), one = S.length === 1; $('looks').hidden = !S.length; if (!S.length) return; const ct = S.every(s => s.court), sm = S.some(s => look(s).p), bg = !ct && S.some(s => !look(s).p), k = look(S[0]); $('style').replaceChildren(new Option(one && !ct ? `Automatic (${Kit.STYLES[k.st]})` : 'Automatic mix', '')); for (const q of [...(sm ? Kit.SMALL : []), ...(bg ? Kit.BIG : []), ...(ct ? Kit.COURT : [])]) $('style').add(new Option(Kit.STYLES[q], q)); const st = [...new Set(S.map(s => s.style || ''))]; $('style').value = st.length === 1 ? st[0] : ''; const same = [...new Set(S.flatMap(s => s.court ? s.res.blds.map((b, i) => look(s, i).st) : look(s).st))]; $('col').replaceChildren(new Option(one && !ct ? `Automatic (${Kit.PAL[k.st][k.col].n})` : 'Automatic mix', '')); if (same.length === 1) Kit.PAL[same[0]].forEach((p, i) => $('col').add(new Option(p.n, i))); $('col').disabled = same.length > 1 || Kit.PAL[same[0]].length < 2; const c = [...new Set(S.map(s => s.col == null ? '' : s.col))]; $('col').value = c.length === 1 ? c[0] : ''; }
$('limit').onchange = () => { rebuild(); redraw(); }; $('zcol').onchange = e => { U.zc.value = e.target.checked ? 1 : 0; for (const t of tiles.values()) zoneGround(t); redraw(); };
$('night').onchange = e => { U.night.value = e.target.checked ? 1 : 0; U.sky.value.set(e.target.checked ? '#101828' : '#c5d6e0'); scene.background = U.sky.value; N.changed(); redraw(); };
function zoneGround(t) { const on = $('zcol').checked; if (on && !t.zg) { const B = builder(); for (const l of t.lots) { const c = hex(zoneColor(l.zone)); try { prism(B, [l.ring.map(p => [p[0] - t.gx, -(p[1] - t.gy)])], .2, c, c); } catch (e) { /* skip */ } } const g = geo(B), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { night: U.night }, vertexShader: 'attribute vec4 col;varying vec3 c;void main(){c=col.rgb;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float night;varying vec3 c;void main(){gl_FragColor=vec4(c*mix(1.,.4,night),.62);}' }); t.zg = new T.Mesh(g, m); t.zg.frustumCulled = false; t.zg.renderOrder = 1; t.grp.add(t.zg); } if (t.zg) t.zg.visible = on; }
$('nav').onclick = e => { const n = e.target.dataset.n; if (!n) return; if (V.st) { if (n === 'l') V.st.yaw -= .4; if (n === 'r') V.st.yaw += .4; if (n === 'up') V.st.pitch += .15; if (n === 'dn') V.st.pitch -= .15; redraw(); return; } const to = { d: V.d, yaw: V.yaw, pitch: V.pitch }; if (n === 'in') to.d = Math.max(35, V.d * .6); if (n === 'out') to.d = Math.min(16000, V.d / .6); if (n === 'l') to.yaw -= .5; if (n === 'r') to.yaw += .5; if (n === 'up') to.pitch = Math.max(.12, V.pitch - .2); if (n === 'dn') to.pitch = Math.min(1.54, V.pitch + .2); go(to, 260); };

// ---------- address search ----------
let book; const AB = { ST: 'STREET', AVE: 'AVENUE', AV: 'AVENUE', RD: 'ROAD', PL: 'PLACE', CT: 'COURT', DR: 'DRIVE', BLVD: 'BOULEVARD', TER: 'TERRACE', LN: 'LANE', PKWY: 'PARKWAY', CIR: 'CIRCLE', SQ: 'SQUARE' };
async function getBook() { if (!book) book = fetch('addr.json').then(r => r.json()).catch(e => { book = null; throw e; }); return book; }
$('q').onfocus = () => getBook().catch(() => {});
async function lookup() {
  const v = $('q').value.toUpperCase().replace(/[.,#]/g, ' ').trim(), ul = $('hits'); const m = v.match(/^(\d+)\s+(.+)$/); if (!m) { ul.hidden = true; return []; }
  let B; try { B = await getBook(); } catch (e) { tip('The address list did not load. Try again.'); return []; } const w = m[2].split(/\s+/).map((s, i) => i && AB[s] || s), out = [];
  for (const [st, list] of B) { const sw = st.split(' '); let i = 0; if (!w.every((x, n) => { if (!n) return sw[0].startsWith(x) && (i = 1); while (i < sw.length && !sw[i].startsWith(x)) i++; return i++ < sw.length; })) continue; const nums = list.split(';').map(s => s.split(',')); const ex = nums.find(q => q[0] === m[1]) ; const near = ex || nums.filter(q => q[0].startsWith(m[1]))[0]; if (near) out.push([ex ? 0 : 1, near[0] + ' ' + st, +near[1], +near[2]]); if (out.length > 60) break; }
  out.sort((a, b) => a[0] - b[0] || a[1].length - b[1].length); const top = out.slice(0, 7);
  ul.replaceChildren(...top.map(o => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = title(o[1]); b.onclick = () => visit(o); li.append(b); return li; })); if (!top.length) { const li = document.createElement('li'); li.textContent = 'No match. Try a number and street, such as 1350 Connecticut Ave NW.'; ul.append(li); } ul.hidden = false; return top;
}
async function visit(o) { $('hits').hidden = true; $('q').value = title(o[1]); try { const t = await loadTile(o[2]); t.lots[o[3]].adr = o[1]; choose(t.lots[o[3]]); lookAt(); } catch (e) { tip('That part of the map did not load. Try again.'); } }
let qt; $('q').oninput = () => { clearTimeout(qt); qt = setTimeout(lookup, 120); }; $('find').onsubmit = async e => { e.preventDefault(); const t = await lookup(); if (t[0]) visit(t[0]); };
document.addEventListener('pointerdown', e => { if (!$('find').contains(e.target)) $('hits').hidden = true; });

// ---------- keep work across a page update ----------
const hot = self.claude && self.claude.hot;
function snap() { try { hot && hot.snapshot && hot.snapshot(() => ({ v: { x: V.x, y: V.y, d: V.d, yaw: V.yaw, pitch: V.pitch }, s: [...sites.values()].map(({ res, pc, ...s }) => s), sel: sel.size < 400 ? [...sel] : [], o: { iz: $('iz').checked, shops: $('shops').checked, per: $('per').value, built: built(), hist: SEG('hist'), hw: $('hw').value, hh: $('hh').value } })); } catch (e) { /* not available */ } }

// ---------- start ----------
function size() { const w = $('map').clientWidth, h = $('map').clientHeight; if (!w || !h) return; ren.setSize(w, h, false); cam.aspect = w / h; redraw(); }
const ro = new ResizeObserver(size); ro.observe($('map'));
let last = performance.now(), tick = 0, tick2 = 0, drawn = 0, slow = 30, slowN = 0, eased = 0, frames = 0;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; if (keys.size) { walk(dt); dirty = true; }
  if (fly) { const k = Math.min(1, (now - fly.t) / fly.ms), e = 1 - (1 - k) ** 3; for (const n in fly.b) V[n] = fly.a[n] + (fly.b[n] - fly.a[n]) * e; if (k >= 1) fly = null; dirty = true; }
  if (now - tick2 > 30 && N) { tick2 = now; if (!drag && !fly || now % 3 < 1) N.tick(); } if (dirty) { const gap = now - drawn; drawn = now; if (gap < 700 && !self.rezone.noAuto) { slow = slow * .85 + gap * .15; if (slow > 75 && ++slowN > 14) { slowN = 0; slow = 30; if (eased++ === 0) { ren.setPixelRatio(1); size(); N.lite(); } else if ($('fine').checked && eased < 4) { $('fine').checked = false; $('fine').onchange({ target: $('fine') }); tip('Fine detail is off to keep the map smooth on this device. You can turn it back on at the bottom.'); } } else if (slow <= 75) slowN = 0; } dirty = false; place(); N.dome.position.copy(cam.position); N.trees(); N.maps(); ren.render(scene, cam); frames++; } if (now - tick > 200) { tick = now; stream(); if (partial && !fly && !drag) { const f = focus(); if (Math.hypot(f[0] - builtAt[0], f[1] - builtAt[1]) > 350) { buildNew(); redraw(); } } } requestAnimationFrame(frame);
}
async function start(d) {
  d = d || {};
  const g = {}; for (const k in Q.Z) (g[Q.Z[k].g] = g[Q.Z[k].g] || []).push(Q.Z[k]); $('zone').add(new Option('Choose a zone', '')); $('zone').add(new Option('Same zone, built out', 'SAME')); for (const n in g) { const o = document.createElement('optgroup'); o.label = n; g[n].forEach(z => o.append(new Option(`${z.name || z.k}: ${z.d}`, z.k))); $('zone').append(o); }
  scene.background = U.sky.value; panel(); size();
  try {
    const r = await fetch('city.json'); city = await r.json(); TS = city.ts; X0 = Math.round((city.base[0] + city.base[2]) / 2 / TS) * TS; Y0 = Math.round((city.base[1] + city.base[3]) / 2 / TS) * TS; city.at = new Map(city.tiles.map((t, i) => [t[0] + ',' + t[1], i])); $('loadp').value = .2;
    const [a, b, c, e] = city.base, base = tex.load('photo/base.jpg', redraw), pg = new T.PlaneGeometry(c - a, e - b); pg.rotateX(-Math.PI / 2); pg.translate((a + c) / 2 - X0, -4, -((b + e) / 2 - Y0)); const bg = gmat(base); bg.uniforms.shOn = { value: 0 }; scene.add(new T.Mesh(pg, bg));
    if (d.o) { $('iz').checked = d.o.iz; $('shops').checked = d.o.shops; $('per').value = d.o.per; for (const n of ['built', 'hist']) { const e = document.querySelector(`input[name=${n}][value=${d.o[n]}]`); if (e) e.checked = true; } if (d.o.hw != null) { $('hw').value = d.o.hw; $('hh').value = d.o.hh; $('hh').disabled = !d.o.hw; } }
    const S = START, ti = city.at.get(Math.floor(S[0] / TS) + ',' + Math.floor(S[1] / TS)); Object.assign(V, { x: S[0] - X0, y: S[1] - Y0 }, d.v || {}); $('loadt').textContent = 'Drawing buildings';
    Landmarks({ inRing, scene, U, X0, Y0 }).then(l => { LMK = l; for (const t of tiles.values()) hideOld(t); if (N) N.changed(); redraw(); }).catch(() => {});
    N = Near.make({ zoneCol: l => hex(zoneColor(l.zone)),  Q, Kit, scene, ren, cam, U, tiles, small, undelta, redraw, focus, V, inRing, siteOf, key, hideOld, city: () => city, kit: () => (kitM = kitM || Kit.material(U)) });
    const t = await loadTile(d.v ? city.at.get(Math.floor((V.x + X0) / TS) + ',' + Math.floor((V.y + Y0) / TS)) ?? ti : ti); $('loadp').value = 1; $('load').hidden = true; requestAnimationFrame(frame);
    if (d.s) { d.s.forEach(s => { run(s); setSite(s); }); (d.sel || []).forEach(k => lotOf(k) && sel.add(k)); after(); }
    else { const x = S[0] - X0, y = S[1] - Y0; for (const T_ of tiles.values()) for (const l of T_.lots) { const q = bbox(l.ring); if (Math.hypot((q[0] + q[2]) / 2 - x, (q[1] + q[3]) / 2 - y) < S[3]) sel.add(l.k); }
      $('zone').value = S[2]; rezone(S[2]); hist.length = 0; $('undo').disabled = true; Object.assign(V, { x, y, d: 210, pitch: .4, yaw: S[4] }); redraw(); }
  } catch (e) { console.error(e); $('load').hidden = false; $('loadt').textContent = 'The map data did not load. Check your connection and reload the page.'; $('loadp').hidden = true; }
}
const START = [401200, 140500, 'SIX', 85, -.5];
self.rezone = { selBox() { let n = 0, x = 0, y = 0, P = []; for (const k of sel) for (const p of lotOf(k).ring) { x += p[0]; y += p[1]; n++; P.push(p); } if (!n) return null; x /= n; y /= n; return [x, y, Math.max(12, ...P.map(p => Math.hypot(p[0] - x, p[1] - y))) + 4]; }, get N() { return N; }, buildNew, nb, V, tiles, sites, sel, loadTile, choose, rezone, lotOf, lotAt, get frames() { return frames; }, get city() { return city; } };
hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
