import sys; sys.path.insert(0,'blk'); from ed import ed
ed('blk/bake.py',("photo(6,'WoodSiding008',desat=.25,con=1.5","photo(6,'WoodSiding008',desat=.85,con=1.35"))
ed('blk/enc.py',(".buffer(-.12).buffer(.12); G['strip']",".buffer(-.12).buffer(.3).difference(RD); G['strip']"))
ed('study/materials.js',("smoothstep(w+aa,w-aa,min(q,1.-q)+vec2(0.))","1.-smoothstep(max(w-aa,0.),w+aa,min(q,1.-q))"),
 ("h2(floor(gl_FragCoord.xy))<smoothstep(2.3,3.3,vLy))discard;","(vIn>1.5||h2(floor(gl_FragCoord.xy))<smoothstep(1.7,3.6,vLy)))discard;"),
 ("14.*length(instanceMatrix[1].xyz),cameraPosition,uCutP,uCut);\\n#ifdef","14.*length(instanceMatrix[1].xyz),cameraPosition,uCutP,uCut)*(length(instanceMatrix[1].xyz)<.62?2.:1.);\\n#ifdef"),
 ("roughness: .62, metalness: 0, envMapIntensity: .75","roughness: .85, metalness: 0, envMapIntensity: .7"),("*b*.32*(1.-uNight)","*b*.17*(1.-uNight)"))
ed('study/buildings.js',("[0, h, -d], C.roof, 0)","[0, h, -d], C.roof, 10)"),("roof: rgb('#b9b6ae')","roof: rgb('#8d8c86')"),("P.wall = P","P.wall = P") if False else ("const F = 3.05;","const F = 3.05;"))
ed('study/houses.js',("const O = [], back = dn < -.8, low = p.h < 5, k = low ? 1 : n, g = low ? p.h - .4 : fh, b0 = low ? .25 : base, sm = b.back;","const O = [], back = dn < -.8, low = p.h < 5, k = low ? 1 : n, g = low ? p.h - .4 : fh, b0 = low ? .25 : base, sm = p === main && dn > -.5 && (V(a) + V(q)) / 2 > main.v1 - 4.2 ? [st.wall, st.wm] : b.back;"))
ed('study/things.js',("c('#8a8f58'), M.grass","c('#7b8149'), M.grass"))
ed('study/main.js',("c('#8d9558'), M.grass","c('#7d844a'), M.grass"),("c('#8b9554'), M.grass","c('#7a8447'), M.grass"),
 ("  function place() { const f = V.st;","  function place() { const f = V.st; ren.toneMappingExposure = S.night ? 1.3 : f ? .98 : .8;"),
 ("'corner', 1, 8, 1, 1)","'corner', 0, 8, 1, 1)"),("'row', 2, 2, 1, 0)","'row', 4, 2, 1, 0)"),
 ("  const Rp = rnd(5);","""  // planted roofs and solar on the new buildings
  const Rp = rnd(5), roof = (x0, y0, x1, y1, h, pv) => { G.poly(P, [[x0 + .5, y0 + .5, x1 - .5, y0 + .5, x1 - .5, y1 - .5, x0 + .5, y1 - .5]], h + .05, c('#77804a'), M.grass); for (let i = 0; i < 46; i++) { const x = x0 + .8 + Rp() * (x1 - x0 - 1.6), y = y0 + .8 + Rp() * (y1 - y0 - 1.6); G.shrub(LP, x, h + .02, -y, .34, .2 + .16 * Rp(), 3, Rp() < .3 ? [1.35, .72, .7] : Rp() < .5 ? [1.2, 1.15, .6] : [.8, .92, .68], 8, Rp); } if (pv) { const K = pen(P, (a, b, e) => [a, b, -e]), nx = Math.floor((x1 - x0 - 2) / 1.12), nz = Math.floor((y1 - y0 - 3) / 2.1); for (let i = 0; i < nx; i++) for (let j = 0; j < Math.min(3, nz); j++) { const x = x0 + 1.1 + i * 1.12, y = y0 + 1.2 + j * 2.1; K.quad([x, h + .32, y], [x + 1.04, h + .32, y], [x + 1.04, h + .72, y + 1.55], [x, h + .72, y + 1.55], c('#12203a'), M.solar, [0, 0, 1, 0, 1, 1.66, 0, 1.66]); K.box(x, x + 1.04, h + .05, h + .7, y + 1.5, y + 1.54, c('#8b8f90'), M.chrome); } } };
  roof(-12.0, -15.6, -2.9, -7.4, 10.43, 0); roof(-21.3, -15.6, -12.2, -7.2, 9.53, 1); roof(-13.3, -29.6, -4.6, -20.2, 9.53, 1); roof(-29.6, -29.4, -20.2, -20.4, 9.35, 0); for (const x of [8.6, 15.85, 23.1]) roof(x, 7.6, x + 7.2, 16.6, 10.3, x > 15 && x < 16 ? 0 : 1);"""))
