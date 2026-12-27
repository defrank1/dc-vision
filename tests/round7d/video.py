"""The flight as a side-by-side film, 7B/7C on the left and the showcase on the right, stepped frame by frame.
  python3 tests/round7d/video.py [folder] [--frames 240] [--part all|approach|walk|leave] [--minutes 8] [--modes base,show]
The film always lasts as long as the flight, so more frames means smoother: 240 is 6 a second, 960 is 24. Drawn frames are kept in
--out/frames, so when the time limit stops it, run the same line again to go on. The film is made once every frame exists.
It is drawn offline. It shows the picture, not the speed of any computer."""
from lib import *
import subprocess, time
a = args(__doc__, frames=240, part='all', minutes=8.0, w=960, h=540); T0 = time.time(); modes = a.modes or ['base', 'show']; F = a.out / f'frames_{a.scene}{a.part}_{a.frames}'; F.mkdir(exist_ok=True); names = dict(base='7B/7C', scale='7D citywide', show='7D showcase')
todo = {m: [i for i in range(a.frames) if not (F / f'{m}_{i:05d}.jpg').exists()] for m in modes}; c = None; left = 0
if any(todo.values()):
    c = Map(a.root, a.w, a.h); c.scene(a); S = c.js("({...Compare.SECONDS,total:Compare.TOTAL})")
    for m in modes:
        if not todo[m]: continue
        lo, hi = dict(all=(0, S['total']), approach=(0, S['approach']), walk=(S['approach'], S['approach'] + S['walk']), leave=(S['approach'] + S['walk'], S['total']))[a.part]; c.mode(m)
        for u in np.linspace(lo, hi, 6): c.path(u / S['total'], 40)     # load the whole route first
        for i in todo[m]:
            if time.time() - T0 > a.minutes * 60: break
            c.path((lo + (hi - lo) * i / max(1, a.frames - 1)) / S['total']); c.js("async()=>{for(let i=0;i<40&&rezone.N.busy();i++){__step();await new Promise(r=>setTimeout(r,12))}__step()}"); m == 'show' and c.js(LOADED); cv2.imwrite(str(F / f'{m}_{i:05d}.jpg'), c.shot(), [1, 94])
        k = len([i for i in range(a.frames) if not (F / f'{m}_{i:05d}.jpg').exists()]); left += k; print(m, a.frames - k, 'of', a.frames, 'frames', flush=True)
    (F / 'length.txt').write_text(str(hi - lo)); check('no page errors', not c.errors, c.errors[:3]); c.close()
if left: note(f'{left} frames to go. Run the same line again.'); done()
sec = float((F / 'length.txt').read_text()); fps = a.frames / sec; out = a.out / f'flight_{a.scene}{a.part}.mp4'; p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{a.w * len(modes)}x{a.h}', '-r', f'{fps:.4f}', '-i', '-', '-r', str(max(24, round(fps))), '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)], stdin=subprocess.PIPE)
for i in range(a.frames):
    I = []
    for m in modes: im = cv2.imread(str(F / f'{m}_{i:05d}.jpg')); [cv2.putText(im, names[m], (16, 32), 0, .7, col, w_, cv2.LINE_AA) for col, w_ in (((0, 0, 0), 4), ((255, 255, 255), 1))]; I.append(im)
    p.stdin.write(cv2.cvtColor(np.hstack(I), cv2.COLOR_BGR2RGB).tobytes())
p.stdin.close(); check('film written', p.wait() == 0 and out.stat().st_size > 10000, f'{out}, {sec:.0f} s, {fps:.1f} drawn frames a second'); done()
