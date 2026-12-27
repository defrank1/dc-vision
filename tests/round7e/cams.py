"""Every frozen camera in the looks asked for, one picture each. Pictures that exist are kept, so a stopped run can go on; --fresh 1 redraws.
  python3 tests/round7e/cams.py [folder] --out DIR [--modes scale,street] [--only w1,w3] [--views street,low] [--w 1200] [--h 750]"""
from lib7e import *
a = args(__doc__, only='', views='street,low', w=1200, h=750, fresh=0, sheet=1); a.w > 760 or note('narrower than 761 pixels counts as a small screen, with the Lighter limits'); want = [(q, k) for q in pick(a.only) for k in a.views.split(',')]; M_ = a.modes or MODES7E; F = lambda q, k, m: a.out / f"{q['name']}_{k}_{m}.png"
for m in M_:
    todo = [(q, k) for q, k in want if a.fresh or not F(q, k, m).exists()]
    for q, k in want: (q, k) in todo or print('kept', F(q, k, m).name)
    if not todo: continue
    c = open7(a.root, a.w, a.h); c.mode(m)
    for q, k in todo: t = time.time(); cam(c, q[k]); c.write(F(q, k, m)); print('saved', F(q, k, m).name, f'{time.time() - t:.0f} s', flush=True)
    check(f'{m}: no page errors', not c.errors, c.errors[:3]); c.close()
if a.sheet and len(M_) > 1:
    for q, k in want: I = [cv2.imread(str(F(q, k, m))) for m in M_]; cv2.imwrite(str(a.out / f"pair_{q['name']}_{k}.jpg"), np.hstack(I), [1, 90])
done()
